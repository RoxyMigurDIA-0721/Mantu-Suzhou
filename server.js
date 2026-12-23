const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const {openStore,password,verify,random,field}=require('./lib/storage')
const {runtime,initial}=require('./lib/agent')
const {check,InputError,validate}=require('./lib/trip')
const {interests}=require('./lib/catalog')
const files=new Map(['index.html','app.js','style.css','planner.js','assets/suzhou.png','assets/scenes.js',
  'assets/more-scenes.js','studio.html','studio.css','studio.js'].map(f=>['/'+f,f]))
for(const [name,f] of Object.entries({'leaflet.js':'leaflet/dist/leaflet.js','leaflet.css':'leaflet/dist/leaflet.css',
  'charts.js':'echarts/dist/echarts.min.js','csv.js':'papaparse/papaparse.min.js','excel.js':'read-excel-file/bundle/read-excel-file.min.js'})){
  files.set('/vendor/'+name,'node_modules/'+f)
}
const types={'.html':'text/html','.js':'application/javascript','.png':'image/png','.css':'text/css'}
async function body(req){
  check(req.headers['content-type']?.split(';')[0]==='application/json','需要 JSON 请求')
  let size=0
  const chunks=[]
  for await(const chunk of req){
    size+=chunk.length
    check(size<=2000000,'数据过大，请分批提交')
    chunks.push(chunk)
  }
  try{return JSON.parse(Buffer.concat(chunks).toString())}catch{throw new InputError('JSON 无效')}
}
async function createServer(file=':memory:'){
  const store=await openStore(file)
  const {one,all,run,places}=store
  const attempts=new Map()
  function throttle(key,max){
    const entry=attempts.get(key)
    if(!entry||entry.end<Date.now()) attempts.set(key,{n:1,end:Date.now()+60000})
    else check(++entry.n<=max,'操作过于频繁，请稍后再试')
  }
  async function api(req,res,url){
    const token=req.headers.cookie?.match(/(?:^|; *)mantu=([a-f0-9]{64})/)?.[1]||''
    const u=one('SELECT u.* FROM users u JOIN sessions s ON s.owner=u.id WHERE token=? AND expires>? AND disabled=0',token,Date.now())
    const admin=u?.role==='admin'
    const profile=u?JSON.parse(u.profile):{}
    if(url==='/api/state') return {places:places(),interests,user:u?{username:u.username,role:u.role,profile}:null,
      model:!!(u&&process.env.LLM_API_KEY),map:!!(u&&process.env.AMAP_KEY),enabled:store.config().enabled}
    if(url==='/api/admin'&&admin) return store.stats()
    if(url==='/api/history'&&u) return all('SELECT * FROM versions WHERE owner=? ORDER BY id DESC LIMIT 80',u.id)
      .map(({body,...r})=>({...r,...JSON.parse(body)}))
    const photo=url.match(/^\/api\/photo\/(\d+)$/)
    if(photo){
      const image=one('SELECT photo FROM places WHERE id=?',+photo[1])?.photo
      check(image,'无图片')
      res.setHeader('Content-Type',image.split(';')[0].slice(5))
      res.end(Buffer.from(image.split(',')[1],'base64'))
      return
    }
    check(req.method==='POST','请登录或检查操作权限')
    const b=await body(req)
    check(b&&typeof b==='object','无效请求')
    const cookie=(value,age)=>res.setHeader('Set-Cookie','mantu='+value+'; HttpOnly; Path=/; SameSite=Strict; Max-Age='+age+(process.env.COOKIE_SECURE==='1'?'; Secure':''))
    if(['/api/register','/api/login'].includes(url)){
      throttle('login:'+req.socket.remoteAddress,20)
      const name=field(b.username,32)
      check(/^[\p{L}\p{N}_-]{2,32}$/u.test(name),'用户名需为 2–32 个汉字、字母、数字、下划线或短横线')
      if(url==='/api/register'){
        check(name.toLowerCase()!=='admin','此名称为系统保留')
        const hash=await password(b.password)
        check(run('INSERT OR IGNORE INTO users(username,password) VALUES(?,?)',name,hash).changes,'用户名已存在')
      }
      const account=one('SELECT * FROM users WHERE username=? AND disabled=0',name)
      check(account,'用户名或密码错误')
      await verify(b.password,account.password)
      const sid=random()
      run('DELETE FROM sessions WHERE expires<=? OR token=?',Date.now(),token)
      run('INSERT INTO sessions VALUES(?,?,?)',sid,account.id,Date.now()+604800000)
      cookie(sid,604800)
      return {}
    }
    if(['/api/plan','/api/interpret','/api/tool'].includes(url)){
      throttle('plan:'+(u?.id||req.socket.remoteAddress),60)
      const poi=places()
      const streaming=req.headers.accept==='application/x-ndjson'&&url!=='/api/tool'
      if(streaming) res.setHeader('Content-Type','application/x-ndjson')
      const log=({name,status,ms},city=null,points=null)=>{
        run('INSERT INTO events(kind,status,ms,city,points) VALUES(?,?,?,?,?)',name,status,ms,city,points)
        if(streaming) res.write(JSON.stringify({event:{name,status,ms}})+'\n')
      }
      const agent=runtime(poi,store.config(),row=>log(row),!!u)
      if(url==='/api/interpret') return agent.interpret(b.c,field(b.text,500),b.history||[],b.itinerary)
      if(url==='/api/tool') return agent.tool(b.name,b.args)
      const start=Date.now()
      try{
        const trip=await agent.plan(b.c,b.fixed)
        log({name:'生成',status:'完成',ms:Date.now()-start},b.c.city,JSON.stringify(trip.days.flatMap(d=>d.stops.map(s=>s.name))))
        return trip
      }catch(error){log({name:'生成',status:'失败',ms:Date.now()-start});throw error}
    }
    check(u,'请先登录')
    switch(url){
      case '/api/logout':
        run('DELETE FROM sessions WHERE token=?',token)
        cookie('',0)
        break
      case '/api/password':
        await verify(b.old,u.password)
        run('UPDATE users SET password=? WHERE id=?',await password(b.password),u.id)
        run('DELETE FROM sessions WHERE owner=? AND token<>?',u.id,token)
        break
      case '/api/profile':{
        const {nickname,favorites,likes,defaults}=b
        check([favorites,likes].every(a=>Array.isArray(a)&&a.length<=500)&&favorites.every(Number.isInteger)&&likes.every(s=>typeof s==='string'&&s.length<41),'档案格式错误')
        check(JSON.stringify(b).length<=20000,'偏好信息过长')
        run('UPDATE users SET profile=? WHERE id=?',JSON.stringify({nickname:field(nickname||'',40,true),favorites,likes,defaults}),u.id)
        break
      }
      case '/api/save':
        check(JSON.stringify(b).length<=150000&&Array.isArray(b.history)&&b.c&&b.trip?.days,'请先生成有效行程')
        validate(b.c,places())
        check(Array.isArray(b.locked)&&b.locked.every(i=>Number.isInteger(i)&&i>=0&&i<b.c.days),'锁定日期无效')
        check(Array.isArray(b.trip.days)&&b.trip.days.length===b.c.days&&Number.isFinite(b.trip.total)&&Number.isFinite(b.trip.km),'无效行程')
        for(const d of b.trip.days){
          check([d.cost,d.minutes].every(Number.isFinite)&&Array.isArray(d.stops)&&d.stops.length>0&&d.stops.length<=7,'无效日期')
          for(const s of d.stops) check([s.id,s.price,s.duration,s.pause,s.trip.cost,s.trip.km,s.trip.time,s.lat,s.lng].every(Number.isFinite),'无效站点')
        }
        run('INSERT INTO versions(owner,thread,body) VALUES(?,?,?)',u.id,field(b.thread),JSON.stringify({history:b.history,trip:b.trip,c:b.c,locked:b.locked}))
        break
      case '/api/remove':
        run('DELETE FROM versions WHERE owner=? AND thread=?',u.id,field(b.thread))
        break
      case '/api/feedback':
        check(Number.isInteger(b.rating)&&b.rating>=1&&b.rating<=5,'评分为 1–5')
        run('INSERT INTO feedback(owner,target,rating,message) VALUES(?,?,?,?)',u.id,field(b.target,180),b.rating,field(b.message,800))
        break
      default:
        check(admin,'仅管理员可用')
        if(url==='/api/resources') store.write(b.rows)
        else if(url==='/api/delete') run('DELETE FROM places WHERE id=?',b.id)
        else if(url==='/api/resolve') run('UPDATE feedback SET resolved=1 WHERE id=?',b.id)
        else if(url==='/api/user'){
          run("UPDATE users SET disabled=? WHERE id=? AND role='user'",Number(!!b.disabled),b.id)
          if(b.disabled) run('DELETE FROM sessions WHERE owner=?',b.id)
        }else if(url==='/api/config'){
          check(Array.isArray(b.enabled)&&b.enabled.every(x=>initial.enabled.includes(x))&&Number.isFinite(b.temperature)&&b.temperature>=0&&b.temperature<=2,'配置无效')
          run('UPDATE settings SET body=?',JSON.stringify({prompt:field(b.prompt,3000),temperature:b.temperature,model:field(b.model,100),enabled:[...new Set(b.enabled)]}))
        }else throw new InputError('未知操作')
    }
    return {}
  }
  const server=http.createServer(async(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: https://tile.openstreetmap.org; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    res.setHeader('Cache-Control','no-store')
    try{
      check(/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(req.headers.host)||req.headers.host===process.env.PUBLIC_HOST,'不支持的主机名')
      const url=req.url.split('?')[0]
      const f=files.get(url==='/'?'/studio.html':url)
      if(f&&req.method==='GET'){
        res.setHeader('Content-Type',types[path.extname(f)]+'; charset=utf-8')
        res.end(await fs.promises.readFile(path.join(__dirname,f)))
      }else if(url.startsWith('/api/')){
        if(req.headers.origin) check(['https://','http://'].some(s=>req.headers.origin===s+req.headers.host),'仅允许同源请求')
        res.setHeader('Content-Type','application/json')
        const result=await api(req,res,url)
        if(!res.writableEnded) res.end(JSON.stringify(result))
      }else{res.statusCode=404;res.end()}
    }catch(e){
      res.statusCode=e instanceof InputError?400:500
      res.end(JSON.stringify({error:e instanceof InputError?e.message:'请求失败，请检查输入或服务配置'}))
    }
  })
  server.on('close',()=>store.db.close())
  return server
}
if(require.main===module){
  fs.mkdirSync('data',{recursive:true})
  const port=Number(process.env.PORT||3000)
  createServer('data/mantu.sqlite').then(server=>server.listen(port,'127.0.0.1',()=>console.log('漫途 http://127.0.0.1:'+port)))
}
module.exports={createServer}
