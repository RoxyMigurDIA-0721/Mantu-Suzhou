const {DatabaseSync}=require('node:sqlite')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const {scrypt,randomBytes,timingSafeEqual}=require('node:crypto')
const derive=require('node:util').promisify(scrypt)
const {check,clock}=require('./trip')
const {minutes}=require('../planner')
const {seed}=require('./catalog')
const {initial}=require('./agent')
const random=()=>randomBytes(32).toString('hex')
async function password(value,salt=random()){
  check(typeof value==='string'&&value.length>=8&&value.length<=128,'密码长度须为 8–128 位')
  return salt+':'+(await derive(value,salt,64)).toString('hex')
}
async function verify(value,hash) {
  check(timingSafeEqual(Buffer.from(await password(value,hash.split(':')[0])),Buffer.from(hash)),'用户名或密码错误')
}
function field(v,n=80,optional=false){
  check(typeof v==='string'&&v.length<=n&&(optional||v.trim()),'文本为空或过长（最多 '+n+' 字）')
  return v.trim()
}
function normalize(row) {
  const p={}
  for(const k of ['name','city','address','category']) p[k]=field(row[k],120)
  for(const k of ['desc','keywords','booking','guide']) p[k]=field(row[k]||'',k==='guide'?8000:500,true)
  for(const [k,min,max] of [['lat',-90,90],['lng',-180,180],['cost',0,100000],['duration',1,1440],['open',0,1439],['close',1,1440]]){
    let v=row[k]
    if(['open','close'].includes(k)&&clock.test(v)) v=minutes(v)
    check((typeof v==='number'||typeof v==='string'&&v.trim())&&+v>=min&&+v<=max&&(['lat','lng'].includes(k)||Number.isInteger(+v)),p.name+' 的 '+k+' 无效')
    p[k]=+v
  }
  check(p.close-p.open>=p.duration,p.name+' 开放窗口不足')
  for(const key of ['tags','closed']){
    const val=row[key]??''
    const list=Array.isArray(val)?val:String(val).split(/[,，;；|\s]+/).filter(Boolean)
    check(list.length<=30,'标签过多')
    p[key]=key==='tags'?list.map(t=>field(t,40)):list.map(Number)
  }
  check(p.closed.every(x=>Number.isInteger(x)&&x>=0&&x<=6),'闭馆日须为 0–6')
  p.prior=.9
  return p
}
async function openStore(file) {
  const db=new DatabaseSync(file)
  db.exec(readFileSync(join(__dirname,'../schema.sql'),'utf8'))
  const one=(s,...args)=>db.prepare(s).get(...args)
  const run=(s,...args)=>db.prepare(s).run(...args)
  const all=(s,...args)=>db.prepare(s).all(...args)
  function transaction(fn) {
    db.exec('BEGIN IMMEDIATE')
    try {fn();db.exec('COMMIT')} catch(e){db.exec('ROLLBACK');throw e}
  }
  function write(rows,bootstrap=false){
    check(Array.isArray(rows)&&rows.length>0&&rows.length<=100,'每次导入 1–100 条')
    transaction(()=>{
      for(const row of rows){
        const p=bootstrap?row:normalize(row)
        const old=row.id?one('SELECT * FROM places WHERE id=?',row.id):null
        check(!row.id||old,'景点不存在')
        check(!one('SELECT id FROM places WHERE name=? AND city=? AND id<>?',p.name,p.city,row.id||-1),'重复景点：'+p.name)
        const photo=row.photo===undefined?old?.photo??null:row.photo
        check(photo===null||typeof photo==='string'&&photo.length<550000&&/^data:image\/(png|jpeg|webp);base64,[\w+/=]+$/.test(photo),'仅限 400 KB 内的 PNG、JPEG 或 WebP')
        if(old){
          const before=JSON.parse(old.body)
          p.atlas=before.atlas
          p.prior=before.prior
          run('UPDATE places SET city=?,name=?,body=?,photo=? WHERE id=?',p.city,p.name,JSON.stringify(p),photo,row.id)
        }else run('INSERT INTO places(city,name,body,photo) VALUES(?,?,?,?)',p.city,p.name,JSON.stringify(p),photo)
      }
      check(one('SELECT count(*) n FROM places').n<=500,'示例库最多支持 500 处景点')
    })
  }
  if(!one('SELECT id FROM settings')){
    write(seed,true)
    run('INSERT INTO settings VALUES(1,?)',JSON.stringify(initial))
  }
  if(process.env.ADMIN_PASSWORD&&!one("SELECT id FROM users WHERE username='admin'")){
    run("INSERT INTO users(username,password,role) VALUES('admin',?,'admin')",await password(process.env.ADMIN_PASSWORD))
  }
  const places=()=>all('SELECT id,body,photo IS NOT NULL AS custom FROM places').map(r=>({...JSON.parse(r.body),id:r.id,custom:r.custom}))
  const config=()=>JSON.parse(one('SELECT body FROM settings').body)
  function stats() {
    const count=items=>{
      const map=new Map()
      for(const x of items) map.set(x,(map.get(x)||0)+1)
      return [...map].sort((a,b)=>b[1]-a[1]).slice(0,8)
    }
    const users=all('SELECT id,username,role,disabled,profile FROM users')
    const plans=all("SELECT city,points FROM events WHERE kind='生成' AND status='完成'")
    return {users:users.map(({profile,...rest})=>rest),feedback:all('SELECT * FROM feedback ORDER BY id DESC LIMIT 100'),
      events:all('SELECT * FROM events ORDER BY id DESC LIMIT 40'),config:config(),
      counts:[[['用户',users.length],['生成',plans.length]],count(plans.map(x=>x.city)),
        count(plans.flatMap(x=>JSON.parse(x.points))),count(users.flatMap(x=>JSON.parse(x.profile).likes||[])),
        all("SELECT kind,count(*) n FROM events WHERE kind IN ('weather','route','detail','around','search') GROUP BY kind").map(x=>[x.kind,x.n])]}
  }
  return {db,one,run,all,write,places,stats,config}
}
module.exports={openStore,password,verify,random,field}
