// All metrics use the same illustrative local POIs, distances and fee rules.
const {performance}=require('node:perf_hooks')
const {places,cases}=require('./cases')
const {solve,leg}=require('../lib/trip')
const {minutes}=require('../planner')
const {runtime,initial,chat}=require('../lib/agent')
const loops=25
function score(c,rows){
  if(!Array.isArray(rows)||rows.length!==c.days||rows.some(d=>!Array.isArray(d)||!d.length))
    return {status:'结构异常或空日'}
  let unknown=0,conflicts=0,total=0,transit=0,tickets=0,distance=0,count=0,validDays=0
  const seen=new Set()
  const [factor,rest,cap]={休闲:[1.2,20,3],标准:[1,10,5],紧凑:[.85,5,7]}[c.pace]
  for(const [i,row] of rows.entries()){
    let last,end=minutes(c.start),valid=row.length<=Math.min(cap,c.limit),lunch=false
    const weekday=(new Date(c.date).getUTCDay()+i)%7
    for(const stop of row){
      count++
      const p=places.find(p=>p.city===c.city&&p.name===stop.name)
      if(!p){unknown++;valid=false;continue}
      const t=leg(last,p,c,{})
      const earliest=end+t.time+(last?rest:0)
      const duration=Math.ceil(p.duration*factor)
      if(!lunch&&minutes(c.start)<780&&Math.max(earliest,p.open)+duration>750){
        lunch=true
        if(stop.enter<Math.max(690,earliest)+45) valid=false
      }
      if(p.closed.includes(weekday)||stop.enter<p.open||stop.finish>p.close) conflicts++
      if(!Number.isInteger(stop.enter)||!Number.isInteger(stop.finish)||stop.enter<earliest||
        stop.finish-stop.enter<duration||stop.finish>minutes(c.end)) valid=false
      tickets+=p.cost*c.people
      transit+=t.cost
      distance+=t.km
      end=stop.finish
      last=p
      seen.add(p.id)
    }
    if(valid) validDays++
  }
  total=tickets+transit+c.food*c.people*c.days+c.hotel*(c.days-1)
  return {status:'有解',catalogMatch:(count-unknown)/count,openConflict:unknown?null:conflicts/count,
    timePass:validDays/c.days,budgetPass:unknown?null:total<=c.budget&&tickets<=c.tickets&&transit<=c.transit,
    cost:unknown?null:total,km:unknown?null:+distance.toFixed(2),uniqueAndRules:seen.size===count&&
      c.must.every(n=>seen.has(n))&&!c.skip.some(n=>seen.has(n))}
}
async function compare(c){
  const input='请按此表单生成行程：'+JSON.stringify(c)
  const prompt='仅返回 JSON 对象 {"days":[[{"name":"精确景点名","enter":入场分钟,"finish":结束分钟}]]}。分钟从当日零点算。无解返回空 days。closed 为周闭馆日（0为周日）。每站间休息休闲20、标准10、紧凑5分钟，时长倍率1.2、1、0.85，跨12:30安排45分钟午餐。food每人每天，hotel全团每晚。'
  const table=places.filter(p=>p.city===c.city).map(({id,name,open,close,closed,duration,cost,lng,lat,tags})=>({id,name,open,close,closed,duration,cost,lng,lat,tags}))
  try{
    const start=performance.now()
    const direct=await chat(initial,[{role:'system',content:prompt},{role:'user',content:input+JSON.stringify(table)}],{response_format:{type:'json_object'}})
    console.log('direct',Math.round(performance.now()-start)+' ms',score(c,JSON.parse(direct.content).days))
  }catch(e){console.log('direct unavailable:',e.message)}
  try{
    const start=performance.now(),a=runtime(places)
    const result=await a.interpret(c,input)
    if(!result.trace.some(r=>r.status==='模型')) throw Error('模型未成功调用，不计入模型组')
    const trip=await a.plan(result.c)
    console.log('agent',Math.round(performance.now()-start)+' ms',score(c,trip.days.map(d=>d.stops)),a.trace)
  }catch(e){console.log('agent:',e.message)}
}
async function main(){
  const online=process.argv.includes('--live')
  if(online&&!process.env.LLM_API_KEY) throw Error('--live 需要 LLM_API_KEY')
  for(const [i,c] of cases.entries()){
    const times=[]
    let report
    for(let n=0;n<loops;n++){
      const t=performance.now()
      try{
        const trip=solve(c,places)
        times.push(performance.now()-t)
        report=score(c,trip.days.map(d=>d.stops))
      }catch(e){
        if(i!==cases.length-1) throw e
        report={status:e.message}
        break
      }
    }
    times.sort((a,b)=>a-b)
    console.log(i+1,c.city,c.days+'d',times.length?'p95 '+times[Math.ceil(.95*loops)-1].toFixed(2)+' ms':'',report)
    if(online) await compare(c)
  }
  if(!online) console.log('Local only. Pass --live to compare with the configured model (billable).')
}
main()
