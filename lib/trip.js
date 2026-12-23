const { minutes } = require('../planner')
class InputError extends Error {}
function check(ok, msg) { if (!ok) throw new InputError(msg) }
function dateAt(date,n) {
  const start=Date.parse(date+'T00:00:00Z')
  check(Number.isFinite(start),'请补充有效出行日期')
  return new Date(start+n*86400000).toISOString().slice(0,10)
}
const pace = {休闲:[1.2,20,3], 标准:[1,10,5], 紧凑:[.85,5,7]}
const clock = /^([01]\d|2[0-3]):[0-5]\d$/
function validate(c, places) {
  check(c && places.some(p=>p.city===c.city),'请选择有景点的城市')
  check(/^\d{4}-\d\d-\d\d$/.test(c.date)&&dateAt(c.date,0)===c.date,'请补充有效出行日期')
  check(typeof c.start==='string'&&typeof c.end==='string'&&clock.test(c.start)&&clock.test(c.end)&&minutes(c.start)<minutes(c.end),'结束时间须晚于出发时间')
  for(const [k,label,low,high] of [['days','天数',1,7],['people','人数',1,30],['limit','每日站数',1,7],
    ['budget','总预算',0,10000000],['food','餐饮',0,100000],['hotel','住宿',0,100000],
    ['tickets','景点费用上限',0,10000000],['transit','交通上限',0,10000000]]){
    check(Number.isInteger(c[k])&&c[k]>=low&&c[k]<=high,label+'须为 '+low+'–'+high+' 的整数')
  }
  check(Object.hasOwn(pace,c.pace)&&['智能','公交','步行','驾车'].includes(c.mode),'请检查节奏或交通方式')
  check(['自动','晴天','雨天'].includes(c.weather),'请检查天气选项')
  for(const k of ['must','skip','likes','favorites']) check(Array.isArray(c[k])&&c[k].length<=500,'请检查偏好')
  check(c.likes.every(s=>typeof s==='string'&&s.length<=40),'请检查兴趣')
  check(c.must.every(id=>!c.skip.includes(id)),'必去和排除不能重叠')
  check([...c.must,...c.skip].every(id=>places.some(p=>p.city===c.city&&p.id===id)),'景点不在当前城市或已下架，请重新选择')
  check(c.days*c.people*c.food+(c.days-1)*c.hotel<=c.budget,'住宿和餐饮已超过总预算')
  for(const k of Object.keys(c.requests||{})) check(+k>=0&&+k<c.days&&String(+k)===k&&Number.isInteger(+k)&&typeof c.requests[k]==='string'&&c.requests[k].length<=40,'指定日期或景点不正确，请调整天数或清除指定安排')
}
function km(a,b) {
  return Math.hypot((a.lat-b.lat)*111,(a.lng-b.lng)*111*Math.cos((a.lat+b.lat)*Math.PI/360))
}
function leg(a,b,c,routes) {
  if(!a) return {mode:'首站',time:0,cost:0,km:0}
  const d=km(a,b)*1.3
  const mode=c.mode==='智能' ? (d<=1.4?'步行':'公交') : c.mode
  const key=[a.id,b.id,mode].join(':')
  const live=routes[key]
  const distance=live?.km??Math.round(d*100)/100
  return {mode,key,source:live?'高德':'估算',km:distance,
    time:live?.time??Math.max(1,Math.ceil(mode==='步行'?d*15:mode==='公交'?12+d*4:6+d*2.5)),
    cost:mode==='步行'?0:mode==='公交'?3*c.people:Math.ceil(10+distance*2.5)*Math.ceil(c.people/4)}
}
function recommend(p,c,rain) {
  const matched=p.tags.filter(t=>c.likes.includes(t))
  const indoor=p.tags.includes('室内场馆')
  const favorite=c.favorites.includes(p.id)
  const reasons=[c.must.includes(p.id)&&'必去',favorite&&'已收藏',rain&&indoor&&'雨天室内',...matched].filter(Boolean)
  return {score:p.prior+matched.length*.42+(favorite ? .5 : 0)+(rain?(indoor?2:-.6):0)-p.cost*c.people/Math.max(c.budget,1),
    reason:reasons.join(' · ')||p.category}
}

// Rebuild every affected day from scratch. The same checks apply to manual edits.
function schedule(list,ctx) {
  const {c,day,date,weather,routes}=ctx
  const [factor,rest,cap]=pace[c.pace]
  if(list.length>Math.min(cap,c.limit)) return {error:'超过每日站数或节奏上限'}
  const stops=[]
  let time=minutes(c.start), lunch=null, transit=0, tickets=0, distance=0, previous
  for(const p of list) {
    if(p.closed.includes(new Date(date).getUTCDay())) return {error:p.name+' 当日闭馆'}
    const trip=leg(previous,p,c,routes)
    const duration=Math.ceil(p.duration*factor)
    const pause=previous?rest:0
    time+=pause
    let arrival=time+trip.time
    if(!lunch&&minutes(c.start)<780&&Math.max(arrival,p.open)+duration>750){
      const start=Math.max(690,arrival)
      lunch={start,end:start+45}
      time=lunch.end
    } else time=arrival
    const enter=Math.max(p.open,time), finish=enter+duration
    if(finish>p.close||finish>minutes(c.end)) return {error:p.name+' 闭馆或行程超时'}
    tickets+=p.cost*c.people
    transit+=trip.cost
    distance+=trip.km
    const {id,name,address,lat,lng,booking,cost,atlas,category}=p
    stops.push({id,name,address,lat,lng,booking,atlas,category,arrival,enter,finish,trip,pause,
      duration,price:cost*c.people,reason:recommend(p,c,/雨|雪/.test(weather)).reason})
    time=finish
    previous=p
  }
  const hotel=day<c.days-1?c.hotel:0,food=c.food*c.people
  return {date,weather,stops,finish:time,lunch,minutes:time-minutes(c.start),tickets,transit,hotel,food,
    cost:tickets+transit+hotel+food,km:Math.round(distance*100)/100}
}
function solve(c,places,{fixed={},forecast={},routes={}}={}) {
  validate(c,places)
  const pool=places.filter(p=>p.city===c.city&&!c.skip.includes(p.id))
  const ids=new Map(pool.map(p=>[p.id,p]))
  const contexts=Array.from({length:c.days},(_,day)=>{
    const date=dateAt(c.date,day)
    const weather=c.weather==='自动'?forecast[date]||'暂无预报':c.weather+'（模拟）'
    return {c,day,date,weather,routes}
  })
  const lists=contexts.map(()=>[])
  const days=contexts.map(ctx=>schedule([],ctx))
  const used=new Set()
  function within(day,trial) {
    let total=0,tickets=0,transit=0
    days.forEach((d,i)=>{
      const row=day===i?trial:d
      total+=row.cost; tickets+=row.tickets; transit+=row.transit
    })
    return total<=c.budget&&tickets<=c.tickets&&transit<=c.transit
  }
  function put(day,list,trial,id) {
    lists[day]=list
    days[day]=trial
    used.add(id)
  }
  for(const [key,row] of Object.entries(fixed)){
    const i=Number(key)
    check(contexts[i]&&String(i)===key&&Array.isArray(row)&&row.length&&row.length<=7,'锁定日期无效或当日没有景点')
    const list=row.map(id=>{
      check(ids.has(id)&&!used.has(id),'锁定景点重复、已排除或已下架')
      used.add(id)
      return ids.get(id)
    })
    const trial=schedule(list,contexts[i])
    check(!trial.error,'第'+(i+1)+'天：'+trial.error)
    check(within(i,trial),'手动或锁定方案超过预算上限')
    days[i]=trial; lists[i]=list
  }
  function bestInsertion(candidates,indices) {
    let best
    for(const i of indices) {
      if(Object.hasOwn(fixed,i)||lists[i].length>=Math.min(c.limit,pace[c.pace][2])) continue
      const ctx=contexts[i]
      for(const p of candidates) {
        if(used.has(p.id)) continue
        const {score}=recommend(p,c,/雨|雪/.test(ctx.weather))
        for(let j=0;j<=lists[i].length;j++){
          const list=lists[i].toSpliced(j,0,p)
          const trial=schedule(list,ctx)
          if(trial.error||!within(i,trial)) continue
          const gain=score-.055*(trial.km-days[i].km)-.002*(trial.minutes-days[i].minutes)
            -lists[i].length*.3+(lists[i].some(a=>a.category===p.category)?0:.25)
          if(!best||gain>best.gain) best={gain,args:[i,list,trial,p.id]}
        }
      }
    }
    return best
  }
  const all=contexts.map(ctx=>ctx.day)
  for(const [key,term] of Object.entries(c.requests||{})){
    const matches=p=>(p.name+p.category+p.tags.join('')).includes(term)
    if(lists[key].some(matches)) continue
    const choice=bestInsertion(pool.filter(matches).sort((a,b)=>Number(c.must.includes(b.id))-Number(c.must.includes(a.id))),[+key])
    check(choice,'第'+(+key+1)+'天无法安排「'+term+'」，请检查闭馆日、预算或锁定状态')
    put(...choice.args)
  }
  for(const p of c.must.map(id=>ids.get(id)).sort((a,b)=>b.closed.length-a.closed.length||a.close-b.close)){
    if(used.has(p.id)) continue
    const choice=bestInsertion([p],all)
    check(choice,'无法安排必去地点 '+p.name+'，请检查闭馆日、时间、预算和锁定安排')
    put(...choice.args)
  }
  // Round-robin filling keeps early days from monopolizing the budget.
  for(let round=0;round<c.limit;round++) for(const i of all){
    if(lists[i].length>round) continue
    const choice=bestInsertion(pool,[i])
    if(choice) put(...choice.args)
  }
  days.forEach((d,i)=>check(d.stops.length,'第'+(i+1)+'天无可行景点，请放宽约束或减少天数'))
  const sum=k=>days.reduce((s,d)=>s+d[k],0)
  return {days,total:sum('cost'),categories:[sum('tickets'),sum('transit'),sum('food'),sum('hotel')],
    km:Math.round(sum('km')*100)/100}
}
module.exports={check,InputError,solve,validate,km,leg,recommend,clock}
