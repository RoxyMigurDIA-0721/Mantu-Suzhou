'use strict'
const $=id=>document.getElementById(id)
const dialog=document.querySelector('dialog')
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const time=m=>[Math.floor(m/60),m%60].map(x=>String(x).padStart(2,'0')).join(':')
const colors=['#10745f','#d37835','#4e70b4','#91649c','#a33e5d','#46858d','#756b37']
const tags=(a,selected)=>a.map(v=>`<option ${v===selected?'selected':''}>${esc(v)}</option>`).join('')
const unique=a=>[...new Set(a)]
const id=()=>crypto.randomUUID()
const localDate=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
let state,c,trip,applied,thread,history,locked,day=0,previous,busy=false
let map,base,routes,markers={},chart,stats=[],toastTimer
const catalog=()=>state.places.filter(p=>p.city===c.city)
const cities=()=>unique(state.places.map(p=>p.city))
const point=n=>state.places.find(p=>p.id===Number(n))
const profile=()=>state.user?.profile||{}
const favorites=()=>profile().favorites||[]
const names=d=>d.stops.map(s=>s.name).join(' → ')
const order=t=>Object.fromEntries(t.days.map((d,i)=>[i,d.stops.map(s=>s.id)]))
const update=(k,v)=>{c[k]=v; pending()}
const styles=document.createElement('style')
styles.textContent=[SCENES,...MORE_SCENES].map((src,i)=>'.atlas'+i+':before{background-image:url('+src+')}').join('')
document.head.append(styles)
function photo(p){
  if(p.custom) return `<img class="photo" style="width:100%;object-fit:cover" src="/api/photo/${+p.id}" alt="">`
  const n=p.atlas
  if(!Number.isInteger(n)) return '<div class="photo blank">'+esc(p.city||applied.city)+'</div>'
  return `<div class="photo atlas${Math.floor(n/12)}" style="--x:${n%3*50}%;--y:${Math.floor(n%12/3)*100/3}%"></div>`
}
async function api(key,data){
  const live=key==='interpret'||key==='plan'
  const res=await fetch('/api/'+key,data?{method:'POST',headers:{'Content-Type':'application/json',Accept:live?'application/x-ndjson':'application/json'},body:JSON.stringify(data)}:{})
  let json
  if(live&&res.body){
    const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
    let buffer=''
    const rows=[]
    while(true){
      const {done,value}=await reader.read()
      if(done) break
      const lines=(buffer+value).split('\n')
      buffer=lines.pop()
      for(const line of lines){
        const {event}=JSON.parse(line)
        rows.push(event)
        trace(rows)
        notice(event.name+' · '+event.status+' · '+event.ms+' ms')
      }
    }
    json=JSON.parse(buffer)
  }else json=await res.json()
  if(!res.ok||json.error) throw Error(json.error||'服务异常')
  return json
}
function notify(msg){
  clearTimeout(toastTimer)
  $('toast').hidden=false
  $('toast').textContent=msg
  toastTimer=setTimeout(()=>$('toast').hidden=true,4000)
}
function notice(text,error=false){
  $('notice').hidden=!text
  $('notice').className=error?'error':''
  $('notice').textContent=text
}
function fail(e){
  if(dialog.open) $('modalError').textContent=e.message
  else {notice(e.message,true);notify(e.message)}
}
function modal(title,html){
  $('modalTitle').textContent=title
  $('modal').innerHTML=html
  $('modalError').textContent=''
  if(!dialog.open) dialog.showModal()
}
$('close').onclick=()=>dialog.close()
function baseConfig(){
  const prefs=profile().defaults||{}
  return {date:localDate(),days:2,people:2,mode:'智能',pace:'标准',start:'09:00',end:'18:00',
    limit:4,budget:1800,tickets:800,transit:400,hotel:320,food:90,weather:'自动',
    ...prefs,city:cities().includes(prefs.city)?prefs.city:cities()[0],
    likes:profile().likes||['历史文化','摄影打卡'],must:[],skip:[],favorites:favorites(),requests:{}}
}
async function load(){
  state=await api('state')
  $('account').disabled=false
  $('account').textContent=state.user?(profile().nickname||state.user.username):'登录 / 注册'
  document.querySelector('[data-view="admin"]').hidden=state.user?.role!=='admin'
  $('services').textContent=(state.model?'模型已配置':'本地规则')+' · '+(state.map?'高德已配置':'本地数据')
}
function fields(schema){
  return schema.map(([k,name,type,min,max])=>`<label>${name}${Array.isArray(type)?
    '<select id="'+k+'">'+tags(type,c[k])+'</select>':
    '<input required id="'+k+'" type="'+type+'" value="'+esc(c[k])+'" '+(min==null?'':'min="'+min+'" max="'+max+'"')+'>'}</label>`).join('')
}
function form(){
  $('inputs').innerHTML=fields([
    ['city','目的地',cities()],['date','出发日期','date'],['days','天数','number',1,7],['people','人数','number',1,30],
    ['start','每日出发','time'],['end','每日结束','time'],['mode','交通方式',['智能','步行','公交','驾车']],
    ['pace','游览节奏',['休闲','标准','紧凑']],['limit','每日最多站数','number',1,7],['budget','全程总预算 / 元','number',0,10000000]
  ])
  $('extra').innerHTML=fields([['tickets','全团景点上限','number',0,10000000],['transit','全团交通上限','number',0,10000000],
    ['food','餐饮 / 人 / 天','number',0,100000],['hotel','全团住宿 / 夜','number',0,100000],['weather','天气策略',['自动','雨天','晴天']]])
  $('likes').innerHTML=unique([...state.interests,...catalog().flatMap(p=>p.tags)]).map(t=>`<button type="button" data-like="${esc(t)}" class="${c.likes.includes(t)?'active':''}">${esc(t)}</button>`).join('')
  $('rules').innerHTML=catalog().map(p=>`<label class="row"><span>${esc(p.name)}</span><select data-rule="${p.id}">${tags(['不限','必去','排除'],c.must.includes(p.id)?'必去':c.skip.includes(p.id)?'排除':'不限')}</select></label>`).join('')
  $('requests').innerHTML=Object.entries(c.requests).map(([i,t])=>`<button type="button" data-clear="${+i}">第 ${+i+1} 天 · ${esc(t)} ×</button>`).join('')
  pending()
}
function pending(){
  $('ruleCount').textContent=c.must.length+' / '+c.skip.length
  const changed=trip&&JSON.stringify(c)!==JSON.stringify(applied)
  $('generate').textContent=changed?'应用更改并重新规划':'确认并规划行程'
  if($('dirty')) $('dirty').hidden=!changed
}
$('params').oninput=({target:t})=>{
  if(t.dataset.rule){
    const n=+t.dataset.rule
    c.must=c.must.filter(x=>x!==n);c.skip=c.skip.filter(x=>x!==n)
    if(t.value!=='不限') c[t.value==='必去'?'must':'skip'].push(n)
  }else{
    c[t.id]=t.type==='number'?t.valueAsNumber:t.value
    if(t.id==='city'){c.must=[];c.skip=[];c.requests={};locked=[];form();if(trip)render()}
  }
  pending()
}
$('params').onsubmit=e=>{e.preventDefault();generate().catch(fail)}
$('defaults').onclick=()=>{c=baseConfig();locked=[];form();if(trip)render()}
function reset(){
  thread=id();history=[];locked=[];day=0;previous=null;trip=null;applied=null
  c=baseConfig();form();notice('');$('message').value=''
}
$('fresh').onclick=()=>{reset();generate().catch(fail)}
function describe(x){
  return [x.city,x.date,x.days+' 天 '+x.people+' 人',x.start+'–'+x.end,x.mode,x.pace,'全团 ¥'+x.budget,
    '每天最多 '+x.limit+' 站',...x.likes,...x.must.map(i=>'必去 '+point(i)?.name),...x.skip.map(i=>'排除 '+point(i)?.name),
    ...Object.entries(x.requests).map(([i,t])=>'第 '+(+i+1)+' 天 '+t)].join(' · ')
}
function working(on){
  busy=on
  for(const el of document.querySelectorAll('#work button,#work input,#work select,header button')) el.disabled=on
}
$('chat').onsubmit=async e=>{
  e.preventDefault()
  if(busy) return
  const text=$('message').value
  working(true);notice('正在解析需求、核对景点…')
  try{
    const itinerary=trip?.days.map((d,i)=>({date:d.date,stops:names(d),locked:locked.includes(i)}))
    const result=await api('interpret',{text,c,history:history.slice(-6),itinerary})
    if(c.city!==result.c.city) locked=[]
    c=result.c
    history.push({text,reply:result.reply,summary:describe(c)})
    $('message').value=''
    form()
    const message=result.reply+' '+describe(c)
    notice(message)
    trace(result.trace)
    modal('确认出行需求',`<p>${esc(result.reply)}</p><p class="callout">${esc(describe(c))}</p>
      <small>${esc(result.trace.map(x=>x.name+' · '+x.status).join(' / '))}</small>
      <div class="row"><button id="adjust">继续修改</button><button class="primary" id="confirm">确认生成</button></div>`)
    $('adjust').onclick=()=>{dialog.close();$('params').scrollIntoView()}
    $('confirm').onclick=()=>{dialog.close();generate().catch(fail)}
  }catch(e){fail(e)}finally{working(false)}
}
$('dialogue').onclick=()=>modal('本次会话',history.map(h=>`<p><b>${esc(h.text)}</b></p><p>${esc(h.reply)}</p><small>${esc(h.summary)}</small>`).join('<hr>')||'还没有对话。输入一句话开始规划。')
async function generate(manual){
  if(busy) return
  working(true)
  notice('正在查询天气、筛选景点并校验时间与预算…')
  try{
    const fixed=manual||Object.fromEntries(locked.map(i=>[i,order(trip)[i]]))
    const next=await api('plan',{c,fixed})
    previous=trip
    trip=next;applied=structuredClone(c);day=Math.min(day,trip.days.length-1)
    notice('')
    render()
    if(innerWidth<801&&previous) $('result').scrollIntoView()
  }catch(e){
    if(!trip) $('result').innerHTML='<h2>暂未生成行程</h2><p>'+esc(e.message)+'</p>'
    throw e
  }finally{working(false)}
}
function trace(rows){
  $('trace').innerHTML='<h2>执行记录</h2>'+rows.map(x=>`<div class="row record"><span>${esc(x.name)}</span><small>${esc(x.status)} · ${+x.ms} ms</small></div>`).join('')
}
function render(){
  const d=trip.days[day]
  const pinned=locked.includes(day)
  $('result').innerHTML=`
    <div class="row"><div><h2>${esc(applied.city)} · ${applied.days} 日行程</h2><small>${applied.people} 人同行　${trip.km} km 站间里程</small></div>
      <button data-action="save" class="outline">保存版本</button></div>
    <p id="dirty" class="danger" hidden>偏好尚未应用，下方是上次结果。</p>
    <div class="days">${trip.days.map((x,i)=>`<button data-day="${i}" class="${i===day?'active':''}"><b>第 ${i+1} 天${locked.includes(i)?' · 锁':''}</b><small>${esc(x.date.slice(5))}</small></button>`).join('')}</div>
    <div class="row"><span>${esc(d.weather)} · ${d.stops.length} 站 · ${Math.floor(d.minutes/60)} 时 ${d.minutes%60} 分</span>
      <button data-action="lock">${pinned?'解锁当天':'锁定当天'}</button></div>
    <div id="timeline">${d.stops.map((s,i)=>`
      <article class="stop" id="stop${s.id}">
        <span class="number" style="background:${colors[day]}">${i+1}</span>
        <div class="stop-body">
          ${i?`<div class="transfer">休息 ${s.pause} 分 · ${esc(s.trip.mode)} ${s.trip.time} 分 / ${s.trip.km} km · ¥${s.trip.cost}（${esc(s.trip.source)}）</div>`:''}
          ${d.lunch&&d.lunch.start>=s.arrival&&d.lunch.end<=s.enter?`<div class="transfer">${time(d.lunch.start)}–${time(d.lunch.end)} 午餐休息</div>`:''}
          <div class="row"><span class="time">${time(s.enter)}–${time(s.finish)}</span><small>${time(s.arrival)} 到达 · ${s.duration} 分钟</small></div>
          <div class="info">${photo({...s,custom:point(s.id)?.custom})}<div>
            <button class="name" data-locate="${s.id}">${esc(s.name)} ⌖</button>
            <div>${s.price?'¥'+s.price:'免费'} · ${esc(s.reason)}</div>
            <small>${esc(s.booking)}</small></div></div>
          <div class="actions"><button data-detail="${s.id}">详情与周边</button>
          ${pinned?'':`<button data-edit="replace" data-i="${i}">替换</button>
          ${i?'<button data-edit="up" data-i="'+i+'">↑ 上移</button>':''}
          <button data-edit="remove" data-i="${i}" class="danger">移除</button>`}</div>
        </div>
      </article>`).join('')}</div>
    <div class="row"><b>当日合计 ¥${d.cost}</b>${pinned?'':'<button data-edit="add">＋ 添加景点</button>'}</div>
    <div class="actions"><button data-action="md">导出 Markdown</button><button data-action="pdf">打印 / PDF</button>
    <button data-action="feedback">评价 / 报错</button>${previous?'<button data-action="diff">对比修改</button>':''}</div>`
  pending();drawMap();finance();trace(trip.trace)
}
function drawMap(){
  if(!map){
    map=L.map('map',{scrollWheelZoom:false})
    base=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'})
    $('tiles').onchange=()=>{$('tiles').checked?base.addTo(map):base.remove()}
    routes=L.layerGroup().addTo(map)
  }
  routes.clearLayers();markers={}
  const bounds=[],current=[]
  trip.days.forEach((d,i)=>{
    const points=d.stops.map((s,j)=>{
      const coords=[s.lat,s.lng]
      const icon=L.divIcon({className:'marker-box',iconSize:[32,32],html:`<div class="marker" style="background:${colors[i]}">${j+1}</div>`})
      const m=L.marker(coords,{icon,title:s.name,zIndexOffset:i===day?500:0,opacity:i===day?1:.7}).addTo(routes)
      if(i===day) current.push(coords)
      m.bindPopup(`<b>${esc(s.name)}</b><br>${esc(s.address)}<br><button data-detail="${s.id}">详情与周边</button>`)
      m.on('click',()=>{
        if(day!==i){day=i;render();markers[s.id].openPopup()}
        document.querySelectorAll('.stop').forEach(el=>el.style.background='')
        $('stop'+s.id).style.background='#edf8f3'
        $('stop'+s.id).scrollIntoView({block:'nearest'})
      })
      markers[s.id]=m
      bounds.push(coords)
      return coords
    })
    L.polyline(points,{color:colors[i],weight:4,opacity:i===day?1:.55}).addTo(routes)
  })
  map.invalidateSize().fitBounds(current,{padding:[32,32],maxZoom:16,animate:false})
  $('legend').innerHTML=trip.days.map((_,i)=>`<button data-day="${i}" style="color:${colors[i]}">● 第${i+1}天</button>`).join('')
  const all=document.createElement('button')
  all.textContent='全程总览'
  all.onclick=()=>map.fitBounds(bounds,{padding:[30,30],maxZoom:16})
  $('legend').append(all)
}
function finance(){
  chart?.dispose()
  $('finance').innerHTML=`<div class="row"><h2>全程预算</h2><small>余 ¥${applied.budget-trip.total}</small></div>
    <span class="total">¥${trip.total}</span> / ¥${applied.budget}
    <progress max="${applied.budget||1}" value="${trip.total}"></progress>
    <select id="metric" aria-label="图表类型">${tags(['费用占比','每日花费 / 元','每日时长 / 分','预算使用 / 元'])}</select><div id="chart"></div>`
  chart=echarts.init($('chart'))
  const labels=['景点','交通','餐饮','住宿']
  $('metric').onchange=()=>{
    const n=$('metric').selectedIndex
    const data=[trip.categories,trip.days.map(d=>d.cost),trip.days.map(d=>d.minutes),[trip.total,applied.budget-trip.total]][n]
    const axis=n===0?labels:n===3?['已用','剩余']:data.map((_,i)=>(i+1)+'日')
    const pie=n===0||n===3
    chart.setOption({color:colors,animation:false,tooltip:{renderMode:'richText'},...(pie?
      {legend:{bottom:0,formatter:s=>s+' ¥'+data[axis.indexOf(s)]},series:[{type:'pie',center:['50%','39%'],radius:['38%','65%'],label:{show:false},data:data.map((value,i)=>({name:axis[i],value}))}]}:
      {grid:{left:48,right:10,bottom:36,top:30},xAxis:{type:'category',data:axis},yAxis:{type:'value'},series:[{type:'bar',data,label:{show:true,position:'top'}}]})},true)
  }
  $('metric').onchange()
}
window.onresize=()=>{chart?.resize();stats.forEach(x=>x.resize());map?.invalidateSize()}
function requireLogin(){
  if(state.user) return true
  account()
  $('modalError').textContent='登录后可保存行程、收藏景点和提交反馈。'
  return false
}
function account(){
  if(!state.user){
    modal('登录或注册',`<form id="login"><label>用户名<input id="username" required autocomplete="username"></label>
      <label>密码（至少 8 位）<input type="password" id="password" autocomplete="current-password" required minlength="8"></label>
      <small>登录后，如已配置外部服务，需求及会话上下文会发给模型，地点与路线会发给地图服务。请勿填写敏感信息。</small>
      <div class="row"><button class="primary" value="login">登录</button><button value="register">注册新账号</button></div></form>`)
    $('login').onsubmit=async e=>{
      e.preventDefault()
      try{
        await api(e.submitter.value,{username:$('username').value,password:$('password').value})
        await load();dialog.close()
        if(profile().defaults&&confirm('加载你的常用偏好？会替换当前未应用的表单。')) {c=baseConfig();form()}
        else c.favorites=favorites()
        notify('已登录')
        if(!$('explore').hidden) explore()
      }catch(e){fail(e)}
    }
  }else{
    modal('个人档案 · '+state.user.username,`
      <label>昵称<input id="nickname" maxlength="40" value="${esc(profile().nickname)}"></label>
      <p>收藏：${esc(favorites().map(n=>point(n)?.name).filter(Boolean).join('、')||'暂无')}</p>
      <button id="prefs" class="primary">保存昵称和当前出行偏好</button>
      <details><summary>修改密码</summary><label>旧密码<input id="old" type="password"></label><label>新密码<input id="password" type="password"></label><button id="change">确认修改</button></details>
      <button id="logout" class="danger">退出登录</button>`)
    $('prefs').onclick=()=>saveProfile($('nickname').value).then(()=>dialog.close()).catch(fail)
    $('change').onclick=()=>api('password',{old:$('old').value,password:$('password').value}).then(()=>{dialog.close();notify('已修改密码')}).catch(fail)
    $('logout').onclick=()=>api('logout',{}).then(()=>location.reload()).catch(fail)
  }
}
$('account').onclick=account
async function saveProfile(nickname){
  const {date,must,skip,requests,favorites,likes,...defaults}=c
  await api('profile',{nickname,likes,favorites,defaults})
  await load();notify('偏好已更新')
}
async function save(copy=false){
  if(!requireLogin()) return
  if(copy) thread=id()
  await api('save',{thread,history:history.slice(-50),trip,c:applied,locked})
  notify(copy?'已复制到新会话':'版本已保存')
}
async function showHistory(){
  const rows=await api('history')
  $('history').innerHTML='<div class="row"><h2>我的行程 · 最近 80 个版本</h2><button id="newThread">＋ 新会话</button></div>'+
    (unique(rows.map(x=>x.thread)).map(key=>{
      const items=rows.filter(r=>r.thread===key)
      return `<article class="record"><div class="row"><h3>${esc(items[0].c.city)} · ${esc(items[0].c.date)}　${items.length} 个版本</h3>
      <button data-remove="${items[0].id}" class="danger">删除会话</button></div>
      ${items.map(x=>`<div class="row"><span>#${x.id} · ${esc(x.created)} UTC · ¥${+x.trip.total} · ${x.history.length} 轮对话</span>
        <span class="inline"><button data-restore="${x.id}">查看并恢复</button><button data-copy="${x.id}">复制</button></span></div>`).join('')}</article>`
    }).join('')||'<p>还没有保存的行程。</p>')
  $('history').onclick=async e=>{
    const a=e.target.dataset
    if(e.target.id==='newThread'){await view('work');$('fresh').click();return}
    const row=rows.find(x=>x.id===Number(a.restore||a.copy||a.remove))
    if(!row) return
    try{
      if(a.remove){
        if(confirm('删除此会话及全部版本？')) {await api('remove',{thread:row.thread});await showHistory()}
      }else{
        previous=trip;trip=row.trip;thread=row.thread;applied=row.c;c=structuredClone(row.c);history=row.history
        c.favorites=favorites();locked=row.locked||[];day=0
        await view('work');form();render();notice('已恢复版本 #'+row.id+'。重新规划时会使用最新景点数据。')
        if(a.copy) await save(true)
      }
    }catch(e){fail(e)}
  }
}
function exportTrip(print){
  const lines=['# 漫途 · '+applied.city+' '+applied.days+' 日行程',describe(applied),
    '总计 ¥'+trip.total+' / ¥'+applied.budget+'　景点、交通、餐饮、住宿：'+trip.categories.join(' / '),
    '以下为教学估算，实际开放、预约及费用请向景区核实。']
  for(const [i,d] of trip.days.entries()){
    lines.push('## 第 '+(i+1)+' 天 · '+d.date+' · '+d.weather+' · ¥'+d.cost)
    for(const s of d.stops){
      if(s.trip.time) lines.push('- 休息 '+s.pause+' 分；'+s.trip.mode+' '+s.trip.time+' 分，'+s.trip.km+' km，¥'+s.trip.cost)
      if(d.lunch&&d.lunch.start>=s.arrival&&d.lunch.end<=s.enter) lines.push('- '+time(d.lunch.start)+'–'+time(d.lunch.end)+' 午餐')
      lines.push('- '+time(s.arrival)+' 到达，'+time(s.enter)+'–'+time(s.finish)+' '+s.name+' · ¥'+s.price+' · '+s.address+' · '+s.reason+' · '+s.booking)
    }
  }
  const text=lines.join('\n\n')
  if(print){$('printout').textContent=text;window.print();return}
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}))
  a.download='漫途-'+applied.date+'.md';a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function feedback(target){
  if(!requireLogin()) return
  modal('评价 · '+target,`<label>满意度<select id="rating">${tags([5,4,3,2,1])}</select></label>
    <label>意见或错误信息<textarea id="comment" maxlength="800"></textarea></label><button id="send" class="primary">提交</button>`)
  $('send').onclick=()=>api('feedback',{rating:+$('rating').value,target,message:$('comment').value}).then(()=>{dialog.close();notify('反馈已提交')}).catch(fail)
}
function edit(action,i){
  if(JSON.stringify(c)!==JSON.stringify(applied)) throw Error('请先应用偏好更改')
  if(locked.includes(day)) throw Error('请先解锁当天')
  const fixed=order(trip),list=fixed[day]
  if(action==='up') [list[i],list[i-1]]=[list[i-1],list[i]]
  else if(action==='remove') list.splice(i,1)
  else{
    const options=catalog().filter(p=>!Object.values(fixed).flat().includes(p.id)&&!c.skip.includes(p.id))
    if(!options.length) throw Error('无可选景点')
    modal(action==='add'?'添加景点':'替换景点',`<select id="choice">${options.map(p=>`<option value="${p.id}">${esc(p.name)} · ¥${p.cost} / 人</option>`).join('')}</select><button id="apply" class="primary wide">校验并应用</button>`)
    $('apply').onclick=()=>{
      if(action==='add') list.push(+$('choice').value)
      else list[i]=+$('choice').value
      dialog.close();generate(fixed).catch(fail)
    }
    return
  }
  return generate(fixed)
}
function explore(){
  $('explore').innerHTML=`<div class="row"><h2>景点库</h2><button id="onlineSearch">查询外部地点</button></div>
    <div class="filters">
    <label>城市<select id="which">${tags(cities(),c.city)}</select></label>
    <label>名称 / 地址<input id="keyword"></label>
    <label>类别<select id="kind">${tags(['全部',...unique(state.places.map(p=>p.category))])}</select></label>
    <label>兴趣<select id="interest">${tags(['全部',...unique(state.places.flatMap(p=>p.tags))])}</select></label>
    <label>单价上限<input id="maxPrice" type="number" min="0" placeholder="不限"></label></div>
    <label><input type="checkbox" id="onlyFavorites">只看收藏</label>
    <div class="cards" id="cards"></div>`
  function filter(){
    const list=state.places.filter(p=>p.city===$('which').value&&(p.name+p.address+p.keywords).includes($('keyword').value)&&
      ($('kind').value==='全部'||p.category===$('kind').value)&&($('interest').value==='全部'||p.tags.includes($('interest').value))&&
      (!$('onlyFavorites').checked||favorites().includes(p.id))&&(!$('maxPrice').value||p.cost<=+$('maxPrice').value))
    const score=p=>p.tags.filter(t=>c.likes.includes(t)).length+Number(favorites().includes(p.id))
    $('cards').innerHTML=list.sort((a,b)=>score(b)-score(a)||b.prior-a.prior).map(p=>`<article>${photo(p)}
      <div class="row"><button data-detail="${p.id}" class="name">${esc(p.name)}</button><span>¥${p.cost}</span></div>
      <small>${esc(p.category)} · ${esc(p.tags.join(' / '))}</small><div class="row">
      <button data-fav="${p.id}">${favorites().includes(p.id)?'★ 已收藏':'☆ 收藏'}</button><button data-must="${p.id}">${c.must.includes(p.id)?'取消必去':'＋ 设为必去'}</button></div></article>`).join('')||'没有匹配的地点。'
  }
  $('explore').oninput=filter
  $('onlineSearch').onclick=()=>showTool('search',{city:$('which').value,keyword:$('keyword').value||'景点'}).catch(fail)
  filter()
}
function detail(n){
  const p=point(n)
  if(!p) throw Error('此地点已下架')
  modal(p.name,`${photo(p)}<p>${esc(p.city+' · '+p.address)}　¥${p.cost} / 人</p><p>${time(p.open)}–${time(p.close)} · ${p.duration} 分 · ${esc(p.booking)}</p>
    <p>${esc(p.desc)}</p><pre>${esc(p.guide)}</pre>
    <div class="inline"><button id="info">查询营业信息</button><button id="review">评价景点</button>
    <button data-must="${n}">${c.must.includes(n)?'取消必去':'保留为必去'}</button></div>
    <label>周边关键词<input id="near" placeholder="餐厅、住宿、车站…"></label>
    <label>半径 / 米<input id="radius" type="number" value="1500" min="100" max="5000"></label>
    <button id="around">查找周边</button><div id="nearby"></div>`)
  $('review').onclick=()=>feedback(p.name)
  for(const k of ['info','around']) $(k).onclick=()=>showTool(k==='info'?'detail':'around',{city:p.city,name:p.name,keyword:k==='around'?$('near').value:'',radius:+$('radius').value}).catch(fail)
}
async function showTool(name,args){
  const {data,source}=await api('tool',{name,args})
  const html='<p>'+esc(source)+'</p>'+ (data.map(p=>`<p class="record"><b>${esc(p.name)}</b> · ${esc(p.address)}<br><small>${esc(p.location||[p.lng,p.lat])}　${esc(p.tel)}　${esc(Number.isInteger(p.open)?time(p.open)+'–'+time(p.close):p.open)}</small></p>`).join('')||'没有匹配结果，请更换关键词。')
  if(name==='search') modal('地点查询',html)
  else if($('nearby')) $('nearby').innerHTML=html
}
async function view(tab){
  if(tab==='history'&&!requireLogin()) return
  for(const key of ['work','history','explore','admin']) $(key).hidden=tab!==key
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===tab))
  window.scrollTo(0,0)
  if(tab==='explore') explore()
  if(tab==='history') await showHistory()
  if(tab==='admin') await admin()
  if(tab==='work'){map?.invalidateSize();chart?.resize()}
}
async function admin(){
  const data=await api('admin'),cfg=data.config
  stats.forEach(x=>x.dispose())
  $('admin').innerHTML=`<h2>运营概览</h2><div class="cards">${data.counts.map((_,i)=>'<div class="stat" id="stat'+i+'"></div>').join('')}</div>
    <h3>景点与城市维护</h3>
    <div class="inline"><button id="create" class="outline">新增地点</button>
      <label>批量导入 CSV、Excel、JSON<input type="file" accept=".csv,.xlsx,.json" id="import"></label></div>
    <div class="scroll">${state.places.map(p=>`<div class="record row"><span>${esc(p.city+' · '+p.category+' · '+p.name)}</span>
      <span class="inline"><button data-resource="${p.id}">编辑</button><button class="danger" data-delete="${p.id}">删除</button></span></div>`).join('')}</div>
    <h3>智能体配置</h3>
    <div class="fields"><label>模型名称<input id="model" value="${esc(cfg.model)}"></label>
    <label>采样温度<input id="temp" type="number" min="0" max="2" step=".1" value="${cfg.temperature}"></label></div>
    <label>系统提示词<textarea id="prompt" rows="4">${esc(cfg.prompt)}</textarea></label>
    <div class="inline">${['search','detail','weather','route','around'].map((name,i)=>`<label><input type="checkbox" name="tool" value="${name}" ${cfg.enabled.includes(name)?'checked':''}>${['搜索','详情','天气','路线','周边'][i]}</label>`).join('')}<button id="configure">保存配置</button></div>
    <h3>用户</h3>${data.users.map(u=>`<div class="row record">${esc(u.username)} · ${esc(u.role)}
      ${u.role==='user'?'<button data-user="'+u.id+'" data-flag="'+u.disabled+'">'+(u.disabled?'启用':'停用')+'</button>':''}</div>`).join('')}
    <h3>反馈</h3>${data.feedback.map(x=>`<div class="row record">${esc(x.target)} · ${x.rating} 星 · ${esc(x.message)}
      ${x.resolved?'已处理':'<button data-resolve="'+x.id+'">标为已处理</button>'}</div>`).join('')||'暂无反馈'}
    <h3>最近执行记录 · UTC</h3><div class="scroll">${data.events.map(x=>`<div class="row record">${esc(x.created)} · ${esc(x.kind)} · ${esc(x.status)} · ${x.ms} ms</div>`).join('')}</div>`
  stats=data.counts.map((rows,i)=>{
    const plot=echarts.init($('stat'+i))
    plot.setOption({title:{text:['注册与生成','热门城市','热门景点','常用兴趣','工具调用'][i],textStyle:{fontSize:14}},
      grid:{left:94,right:28,bottom:16,top:36},xAxis:{type:'value',show:false},yAxis:{type:'category',inverse:true,
        axisLabel:{width:84,overflow:'truncate'},data:rows.map(a=>a[0])},series:[{type:'bar',barMaxWidth:15,color:colors[i],
        label:{show:true,position:'right'},data:rows.map(a=>a[1])}]})
    return plot
  })
  $('create').onclick=()=>resource()
  $('configure').onclick=()=>api('config',{model:$('model').value,prompt:$('prompt').value,temperature:+$('temp').value,
    enabled:[...document.querySelectorAll('[name=tool]:checked')].map(el=>el.value)}).then(()=>notify('已更新')).catch(fail)
  $('import').onchange=async e=>{
    try{
      const file=e.target.files[0]
      if(!file||file.size>1900000) throw Error('请选择小于 1.9 MB 的文件')
      let rows
      if(/\.xlsx$/i.test(file.name)){
        const [cols,...values]=await readXlsxFile(file)
        rows=values.map(row=>Object.fromEntries(cols.map((k,i)=>[k,row[i]])))
      }else if(/\.csv$/i.test(file.name)){
        const result=Papa.parse(await file.text(),{header:true,skipEmptyLines:'greedy'})
        if(result.errors.length) throw Error('请检查 CSV 列数和表头')
        rows=result.data
      }else rows=JSON.parse(await file.text())
      if(!Array.isArray(rows)||rows.some(r=>r.id)) throw Error('仅支持新增记录的数组，请去掉 id 列')
      if(confirm('确认导入 '+rows.length+' 条资源？')) await manage('resources',{rows})
    }catch(e){fail(e)}
    e.target.value=''
  }
}
async function manage(key,payload){
  await api(key,payload);dialog.close();await load();await admin();form();notify('已更新')
}
function resource(p={}){
  const keys={city:'城市',name:'名称',category:'类别',address:'详细地址',lng:'经度',lat:'纬度',cost:'门票 / 元',duration:'游览分钟',open:'开放 HH:mm',close:'关闭 HH:mm',closed:'闭馆星期 0–6',tags:'标签（逗号分隔）',booking:'预约提示',keywords:'关键词'}
  modal('景点档案',`<form id="resource"><div class="fields">${Object.entries(keys).map(([k,n])=>`<label>${n}<input name="${k}" value="${esc(p[k])}"></label>`).join('')}</div>
    <label>介绍<textarea name="desc">${esc(p.desc)}</textarea></label>
    <label>攻略<textarea name="guide">${esc(p.guide)}</textarea></label>
    <label>导入攻略文本<input type="file" id="guideFile" accept=".txt,.md"></label>
    <label>自有实景图片<input type="file" id="photoFile" accept="image/jpeg,image/png,image/webp"></label>
    <label><input type="checkbox" id="clearPhoto">移除自定义图片</label>
    <button class="primary wide">保存档案</button></form>`)
  for(const k of ['open','close']) if(p.id) $('resource').elements[k].value=time(p[k])
  $('guideFile').onchange=async e=>{$('resource').elements.guide.value=await e.target.files[0].text()}
  $('resource').onsubmit=async e=>{
    e.preventDefault()
    try{
      const row={...Object.fromEntries(new FormData(e.target)),id:p.id}
      const file=$('photoFile').files[0]
      if($('clearPhoto').checked) row.photo=null
      else if(file) row.photo=await new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)
      })
      await manage('resources',{rows:[row]})
    }catch(e){fail(e)}
  }
}
document.addEventListener('click',async e=>{
  const btn=e.target.closest('button')
  if(!btn||busy) return
  const a=btn.dataset
  try{
    if(a.view) await view(a.view)
    if(a.like){update('likes',c.likes.includes(a.like)?c.likes.filter(x=>x!==a.like):[...c.likes,a.like]);form()}
    if(a.clear){delete c.requests[a.clear];form()}
    if(a.day){day=+a.day;render()}
    if(a.locate){markers[a.locate].openPopup();$('map').scrollIntoView({block:'nearest'})}
    if(a.detail) detail(+a.detail)
    if(a.edit) await edit(a.edit,+a.i)
    if(a.fav&&requireLogin()){
      const n=+a.fav
      const list=favorites().includes(n)?favorites().filter(x=>x!==n):[...favorites(),n]
      await api('profile',{...profile(),likes:profile().likes||c.likes,favorites:list})
      await load();update('favorites',list);$('explore').oninput()
    }
    if(a.must){
      const n=+a.must
      if(c.city!==point(n).city){
        if(!confirm('切换目的地并清除原必去、排除和日期锁定？')) return
        c.city=point(n).city;c.skip=[];c.must=[];c.requests={};locked=[]
      }
      c.skip=c.skip.filter(x=>x!==n)
      c.must=c.must.includes(n)?c.must.filter(x=>x!==n):[...c.must,n]
      dialog.close();form()
      if(!$('explore').hidden) $('explore').oninput()
      notify('已更新偏好，请在工作台确认生成')
    }
    if(a.resource) resource(point(a.resource))
    if(a.delete&&confirm('确认删除该景点？')) await manage('delete',{id:+a.delete})
    if(a.user) await manage('user',{id:+a.user,disabled:!Number(a.flag)})
    if(a.resolve) await manage('resolve',{id:+a.resolve})
    switch(a.action){
      case 'lock':
        locked=locked.includes(day)?locked.filter(x=>x!==day):[...locked,day]
        render();break
      case 'save':await save();break
      case 'md':exportTrip(false);break
      case 'pdf':exportTrip(true);break
      case 'feedback':feedback(applied.city+' '+applied.date+' 行程');break
      case 'diff':
        modal('调整前后',`<div class="callout">¥${previous.total} → ¥${trip.total}　${previous.km} → ${trip.km} km</div>`+
          Array.from({length:Math.max(previous.days.length,trip.days.length)},(_,i)=>`<h3>第 ${i+1} 天</h3>
          <p>原：${esc(previous.days[i]?names(previous.days[i]):'—')}</p>
          <p>现：${esc(trip.days[i]?names(trip.days[i]):'—')}</p>`).join(''))
    }
  }catch(e){fail(e)}
})
load().then(()=>{reset();return generate()}).catch(fail)
