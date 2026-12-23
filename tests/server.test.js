const test=require('node:test')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const {createServer}=require('../server')
const {standard:c}=require('./cases')

test('HTTP：注册、登录、持久化、隔离、反馈、角色、密码与注销',async t=>{
  process.env.ADMIN_PASSWORD=randomUUID()
  delete process.env.LLM_API_KEY
  delete process.env.AMAP_KEY
  const server=await createServer()
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  t.after(()=>server.close())
  const url='http://127.0.0.1:'+server.address().port
  const client=()=>{
    let cookie=''
    return async(key,body,status=200)=>{
      const res=await fetch(url+'/api/'+key,{method:body?'POST':'GET',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)})
      const data=await res.json()
      assert.equal(res.status,status,JSON.stringify(data.error))
      if(res.headers.get('set-cookie')) cookie=res.headers.get('set-cookie').split(';')[0]
      return data
    }
  }
  const alice=client(),bob=client(),admin=client(),password=randomUUID()
  const trip=await alice('plan',{c})
  const version={trip,c,thread:'one',history:[],locked:[0]}
  await alice('save',version,400)
  await alice('register',{username:'alice',password})
  await alice('save',version)
  await alice('feedback',{target:'路线',rating:4,message:'建议'})
  await alice('resources',{rows:[]},400)
  await bob('register',{username:'bob',password})
  assert.deepEqual(await bob('history'),[])
  await bob('remove',{thread:'one'})
  assert.equal((await alice('history')).length,1)
  await alice('password',{old:password,password:password+'x'})
  await alice('logout',{})
  await alice('login',{username:'alice',password},400)
  await alice('login',{username:'alice',password:password+'x'})
  await admin('login',{username:'admin',password:process.env.ADMIN_PASSWORD})
  const stats=await admin('admin')
  assert.equal(stats.feedback.length,1)
  await admin('user',{id:stats.users.find(x=>x.username==='bob').id,disabled:true})
  await bob('history',undefined,400)
  for(const path of ['/.env','/data/mantu.sqlite','/.git/config','/server.js']) assert.equal((await fetch(url+path)).status,404)
})
