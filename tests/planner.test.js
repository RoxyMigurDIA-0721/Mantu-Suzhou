const test = require('node:test')
const assert = require('node:assert/strict')
const {defaults,rank,plan,minutes,POI,visual,transfer}=require('../planner')
const solve=c=>plan(c,rank(c))

function verify(c,r) {
  assert.ok(!r.error,r.error)
  const ids=r.stops.map(s=>s.id)
  assert.equal(ids.length,new Set(ids).size)
  assert.ok(ids.length>0 && ids.length<=c.limit)
  assert.ok(c.must.every(id=>ids.includes(id)))
  assert.ok(c.skip.every(id=>!ids.includes(id)))
  let prev,time=minutes(c.start),cost=0,travel=0,wait=0
  for(const s of r.stops){
    const p=POI[s.id],t=transfer(prev,p)
    assert.deepEqual(s.trip,t)
    assert.equal(s.enter,Math.max(p.open,time+t.time))
    assert.equal(s.wait,s.enter-time-t.time)
    assert.equal(s.finish,s.enter+p.duration)
    assert.ok(s.finish<=p.close)
    cost+=p.cost+t.cost
    time=s.finish
    prev=p
    travel+=t.time
    wait+=s.wait
  }
  assert.equal(r.cost,cost)
  assert.equal(r.finish,time)
  assert.equal(r.travel,travel)
  assert.equal(r.wait,wait)
  assert.ok(r.cost<=c.budget && time<=minutes(c.end))
}
// Independent enumeration, without branch bounds or sorted expansion.
function exhaustive(c) {
  let best=-Infinity
  const scores=rank(c).sort((a,b)=>a.id-b.id)
  function enumerate(ids,clock,cost,score){
    if(ids.length&&c.must.every(id=>ids.includes(id))) best=Math.max(best,score)
    if(ids.length===c.limit) return
    for(const p of scores){
      if(ids.includes(p.id)||c.skip.includes(p.id)) continue
      const t=transfer(POI[ids.at(-1)],p)
      const wait=Math.max(0,p.open-clock-t.time)
      const finish=clock+t.time+wait+p.duration,total=cost+t.cost+p.cost
      if(finish>minutes(c.end)||finish>p.close||total>c.budget)continue
      const fresh=!ids.some(i=>POI[i].category===p.category)
      enumerate([...ids,p.id],finish,total,score+p.score+(fresh ? .17 : 0)-.004*t.time-.002*wait)
    }
  }
  enumerate([],minutes(c.start),0,0)
  return best
}
test('默认行程及零预算行程均满足硬约束',()=>{
  for(const budget of [0,20,80,200,500]){
    const c={...defaults(),budget}
    verify(c,solve(c))
  }
})
test('必去、跳过和等候时间',()=>{
  const c={...defaults(),start:'07:00',must:[1],limit:1,skip:[0]}
  const r=solve(c)
  verify(c,r)
  assert.equal(r.wait,120)
})
test('恰好闭馆时完成可行，少一分钟无解',()=>{
  const c={...defaults(),must:[1],start:'15:30',end:'17:00'}
  verify(c,solve(c))
  assert.ok(solve({...c,start:'15:31'}).error)
})
test('报告不可行约束',()=>{
  for(const opts of [{budget:0,must:[0]},{start:'18:00'},{limit:1,must:[0,1]},
    {must:[2],skip:[2]},{skip:POI.map(p=>p.id)},{end:'09:30'}])
    assert.ok(solve({...defaults(),...opts}).error)
})
test('更换文字或图片改变第一推荐',()=>{
  assert.equal(rank({...defaults(),query:'寒山寺'})[0].id,8)
  const vector=color=>visual(Uint8Array.from({length:64*64*4},(_,i)=>i%4===color?255:0))
  const image=vector(0),other=vector(2)
  assert.equal(rank({...defaults(),image},POI.map(p=>p.id===9?image:other))[0].id,9)
})
test('36 个地点都有片区，按完整名称能找到且能排为单站行程',()=>{
  assert.equal(POI.length,36)
  for(const p of POI){
    assert.ok(p.area)
    const c={...defaults(),limit:1,query:p.name}
    assert.equal(rank(c)[0].id,p.id)
    const r=solve(c)
    verify(c,r)
    assert.equal(r.stops[0].id,p.id)
  }
})
test('跨片区必去和七站规划',()=>{
  for(const opt of [{must:[27,29]}, {limit:7}, {budget:0,must:[30]}, {must:[24,25],budget:203,end:'21:00'}]){
    const c={...defaults(),...opt}
    verify(c,solve(c))
  }
  assert.ok(solve({...defaults(),must:[24,25],budget:202,end:'21:00'}).error)
  assert.ok(solve({...defaults(),must:[25,32]}).error)
})
test('分支定界与穷举的最优值一致',()=>{
  for(let i=0;i<48;i++){
    const first=i*7%POI.length
    const skip=POI.filter(p=>(p.id-first+POI.length)%POI.length>=12).map(p=>p.id)
    const c={...defaults(),budget:(i*37)%260,limit:1+i%5,query:['','茶','金鸡湖'][i%3],
      must:i%2?[first]:[],skip,end:['12:00','16:00','21:00'][i%3]}
    const best=exhaustive(c),r=solve(c)
    if(best===-Infinity)assert.ok(r.error)
    else{verify(c,r);assert.ok(Math.abs(best-r.value)<1e-8)}
  }
})
