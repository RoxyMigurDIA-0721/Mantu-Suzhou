const test=require('node:test')
const assert=require('node:assert/strict')
const {places,standard:c,cases}=require('./cases')
const {solve}=require('../lib/trip')
const {runtime,initial}=require('../lib/agent')
const {openStore}=require('../lib/storage')
test('多城市、人数、天气、节奏与预算：逐站核算',()=>{
  for(const config of cases.slice(0,-1)){
    const t=solve(config,places)
    assert.equal(t.days.length,config.days)
    assert.ok(t.total<=config.budget)
    assert.equal(t.total,t.categories.reduce((a,b)=>a+b))
    const ids=new Set()
    for(const d of t.days){
      let end=540,price=config.food*config.people+d.hotel
      for(const s of d.stops){
        const p=places.find(p=>p.id===s.id)
        assert.equal(p.city,config.city)
        assert.ok(!ids.has(s.id))
        ids.add(s.id)
        assert.ok(s.enter>=p.open&&s.finish<=Math.min(1080,p.close))
        assert.equal(s.arrival,end+s.pause+s.trip.time)
        assert.ok(s.enter>=s.arrival)
        assert.ok(!p.closed.includes(new Date(d.date).getUTCDay()))
        end=s.finish
        price+=p.cost*config.people+s.trip.cost
      }
      assert.equal(d.cost,price)
    }
  }
})
test('锁定、排除和必去都不可被二次规划静默覆盖',()=>{
  const t=solve({...c,must:[1],skip:[3]},places,{fixed:{0:[2,7]}})
  assert.deepEqual(t.days[0].stops.map(s=>s.id),[2,7])
  assert.ok(t.days[1].stops.some(s=>s.id===1))
  assert.ok(!t.days[1].stops.some(s=>s.id===3))
  assert.throws(()=>solve(c,places,{fixed:{0:[1],1:[1]}}),/重复/)
  assert.throws(()=>solve({...c,must:[1]},places,{fixed:{0:[2],1:[3]}}),/必去/)
  assert.throws(()=>solve({...c,skip:[1],must:[1]},places),/重叠/)
})
test('闭馆与时间冲突、分类超支、日期异常均不可通过',()=>{
  assert.throws(()=>solve(cases.at(-1),places),/闭馆/)
  assert.throws(()=>solve({...c,date:'2027-02-30'},places),/日期/)
  assert.throws(()=>solve({...c,budget:120},places),/住宿/)
  assert.throws(()=>solve({...c,tickets:100,must:[1]},places),/必去/)
  assert.throws(()=>solve({...c,transit:0,mode:'公交'},places,{fixed:{0:[2,3]}}),/预算/)
  assert.throws(()=>solve({...c,end:'09:15'},places),/无可行/)
  assert.equal(solve({...c,date:'2027-03-01',must:[2]},places).days[1].stops.some(s=>s.id===2),true)
})
test('多轮需求、日期指定、室内倾向与雨天替换',async()=>{
  const a=runtime(places,initial,()=>{},false)
  const x=await a.interpret(c,'杭州 3 天，3 人，预算 2300 元，第二天去博物馆')
  assert.equal(x.c.days,3);assert.equal(x.c.people,3);assert.equal(x.c.budget,2300)
  const y=await a.interpret(x.c,'下雨天换成室内，减少步行')
  assert.equal(y.c.mode,'公交');assert.equal(y.c.weather,'雨天')
  const t=await a.plan(y.c)
  assert.ok(t.days[1].stops.some(s=>s.name.includes('博物馆')))
  const z=await a.interpret(c,'必去拙政园，不去平江路')
  assert.deepEqual(z.c.must,[1]);assert.deepEqual(z.c.skip,[3])
  await assert.rejects(()=>a.interpret(c,'第六天去博物馆'),/指定日期/)
})
test('事务导入：同城重名、无效时段、越界经纬度均回滚',async()=>{
  const store=await openStore(':memory:')
  try{
    const row={...places[0],id:undefined,name:'测试景点'}
    assert.throws(()=>store.write([row,row]),/重复/)
    assert.throws(()=>store.write([{...row,lat:95}]),/lat/)
    assert.throws(()=>store.write([{...row,close:'07:40'}]),/窗口/)
    assert.equal(store.places().length,48)
    store.write([{...row,tags:'亲子娱乐,徒步游览',closed:'0,6'}])
    assert.deepEqual(store.places().at(-1).closed,[0,6])
  }finally{store.db.close()}
})
test('模拟模型 Function Calling 往返、高德天气与交通回填，以及异常降级',async t=>{
  const old={...process.env}
  process.env.LLM_API_KEY=process.env.AMAP_KEY='mock'
  t.after(()=>{for(const k of ['LLM_API_KEY','AMAP_KEY']) if(old[k]) process.env[k]=old[k];else delete process.env[k]})
  let calls=0
  const mock=t.mock.method(global,'fetch',async(url,options)=>{
    if(url.includes('weatherInfo')) return Response.json({status:'1',forecasts:[{casts:[{date:c.date,dayweather:'小雨'}]}]})
    if(url.includes('/direction/')) return Response.json({status:'1',route:{paths:[{duration:'600',distance:'800'}]}})
    const body=JSON.parse(options.body)
    calls++
    if(calls===2) assert.equal(body.messages.at(-1).role,'tool')
    const fn=calls===1?['weather',{city:c.city}]:['confirm',{people:3,reply:'已调整'}]
    return Response.json({choices:[{message:{role:'assistant',tool_calls:[{id:'t',type:'function',function:{name:fn[0],arguments:JSON.stringify(fn[1])}}]}}]})
  })
  const a=runtime(places)
  const x=await a.interpret(c,'3人')
  assert.equal(x.c.people,3);assert.equal(calls,2)
  const trip=await a.plan(x.c,{0:[1,2]})
  assert.equal(trip.days[0].weather,'小雨')
  assert.equal(trip.days[0].stops[1].trip.source,'高德')
  assert.equal(trip.days[0].stops[1].trip.time,10)
  mock.mock.mockImplementation(async()=>{throw new DOMException('timeout','TimeoutError')})
  const b=runtime(places)
  assert.equal((await b.interpret(c,'改为4人')).c.people,4)
  assert.ok((await b.plan(c)).trace.some(x=>x.status.includes('超时')))
})
