const $=id=>document.getElementById(id)
if(location.protocol!=='file:'){
  const studio=document.createElement('a')
  studio.href='/'
  studio.textContent='← 多日工作台'
  studio.className='link'
  document.querySelector('.hero').append(studio)
}
const shapes={
  art:'M12 3a9 9 0 1 0 0 18q3 0 2-3t3-4q5 0 4-5Q19 3 12 3ZM7 11h.2M10 7h.2M15 7h.2M18 10h.2',
  hills:'M2 20 10 5l5 9 3-5 5 11ZM7 11l3 2 3-2M20 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  fun:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 10h.1M16 10h.1M8 14q4 5 8 0',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4 2.83q-1 .4-1 2M12 17h.01',
  filter:'M3 6h4m4 0h10M3 18h10m4 0h4M3 12h12m4 0h2M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  rotate:'M3 11a9 9 0 1 1 2 7M3 4v7h7',x:'M6 6l12 12M18 6 6 18',
  stars:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3ZM18 2v6m-3-3h6M19 17v4m-2-2h4',
  garden:'M12 2v3Q8 9 2 9l4 3h12l4-3Q16 9 12 5M6 12v8m12-8v8M10 12v8m4-8v8M3 21h18',
  museum:'M2 9 12 3l10 6zM5 12v6m5-6v6m4-6v6m5-6v6M2 21h20',
  bridge:'M2 16v-5Q12 2 22 11v5M5 16a7 6 0 0 1 14 0M3 11V6m6 2V4m6 4V4m6 7V6M2 20q2 2 5 0t5 0 5 0 5 0',
  tea:'M3 7h14v6a7 7 0 0 1-14 0zM17 8h2a3 3 0 0 1 0 6h-2M2 21h17M7 2v2m5-2v2',
  moon:'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11M17 3v6m-3-3h6',
  food:'M2 11h20a10 9 0 0 1-20 0M8 21h8M8 11 19 2m-7 9 10-6',
  photo:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 17l5-5 4 4 4-6 5 6M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  route:'M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M22 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 6h10a3 3 0 1 1 0 6H6a3 3 0 1 0 0 6h10',
  save:'M6 3h12q1 0 1 1v17l-7-5-7 5V4q0-1 1-1Z',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  pin:'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  time:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
  wallet:'M20 9V7H5q-2 0-2-2t2-2h13v4M3 5v14q0 2 2 2h15V9M21 12h-5v4h5z',
  walk:'M15 4a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0M5 12l2-4 5-1 4 4h3M12 7l-2 7 5 3 1 5M10 14l-2 5-4 2',
  bus:'M5 19h14q1 0 1-2V6q0-3-3-3H7Q4 3 4 6v11q0 2 1 2M4 12h16M7 19v2m10-2v2M8 16h.1m8 0h.1',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1',
  map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3ZM9 3v15m6-12v15',
  arrow:'M9 6l6 6-6 6',ok:'M4 12l5 5L20 6',
  ticket:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4zM15 6v2m0 3v2m0 3v2'
}
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${shapes[name]}"/></svg>`
document.querySelectorAll('i[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const categoryIcon=['garden','museum','bridge','food','moon','tea','art','hills','fun']
$('browse').textContent=`探索 ${POI.length} 处 →`
const tag=p=>`<span class="tag type${categories.indexOf(p.category)}">${p.category}</span>`
const photo=id=>`<div class="photo atlas${Math.floor(id/12)}" role="img" aria-label="${POI[id].name}配图" style="--x:${id%3*50}%;--y:${Math.floor(id%12/3)*100/3}%"></div>`
const duration=m=>(m>=60?Math.floor(m/60)+'小时':'')+(m%60?m%60+'分钟':'')
const price=p=>p.cost?'¥'+p.cost:'免费'
const atlases=[SCENES,...MORE_SCENES].map((src,i)=>{
  const img=new Image()
  img.src=src
  const sheet=document.createElement('style')
  sheet.textContent=`.atlas${i}:before{background-image:url(${src})}`
  document.head.append(sheet)
  return img
})
function feature(img,id){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=64
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,64,64)
  if(id===undefined) ctx.drawImage(img,0,0,64,64)
  else ctx.drawImage(img,(id%3)*512+2,Math.floor(id/3)*256+2,508,252,0,0,64,64)
  return visual(ctx.getImageData(0,0,64,64).data)
}
const features=[]
const indexed=Promise.all(atlases.map(img=>img.decode())).then(()=>{
  for(const p of POI) features.push(feature(atlases[Math.floor(p.id/12)],p.id%12))
})
let draft=defaults(), applied, ranked, result, mode='list', timer, preview='',reading=0
function notify(msg){
  clearTimeout(timer)
  $('toast').textContent=msg
  $('toast').hidden=false
  timer=setTimeout(()=>$('toast').hidden=true,2600)
}
function dialog(title,body){
  $('dialogBody').innerHTML=`<h2 id="dialogTitle">${title}</h2>`+body
  $('modal').showModal()
  $('modal').scrollTop=0
}
$('close').onclick=()=>$('modal').close()
$('modal').onclick=e=>{
  if(e.target===$('modal')){
    const r=e.target.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) e.target.close()
  }
}
$('help').onclick=()=>dialog('使用指南',`
  <h3>选择想去的地方</h3><p>设置游览时段、预算、兴趣和最多站数。可在「景点探索」查看图文匹配结果。在「必去与跳过」中设置硬性要求，再点击「智能规划行程」。</p>
  <h3>图片如何影响行程？</h3><p>参考图只在浏览器里分析颜色分布和纹理，与 ${POI.length} 张 AI 生成的示意配图比较。文字采用关键词与相邻汉字匹配，不理解否定句。点击行程中的站点可查看匹配依据。</p>
  <h3>时间与费用怎么计算？</h3><p>从首站开始，至末站结束。预算含景点、体验、已列餐食及站间公交，不含往返首末站的交通与其他消费。系统不会自动预留午餐，请按需设置必去餐饮点。</p>
  <p>开放时段、坐标、票价、交通均为模拟数据，不含预约、节假日和实时路况。路线图仅示意游览顺序。出行前请核实实际信息。</p>
  <h3>保存与导出</h3><p>行程仅保存在此浏览器，包括偏好和图片特征，不保存上传的原图。导出可获得文本行程单。</p>`)
function updateBudget(){
  $('amount').textContent='¥ '+$('budget').value
  $('budget').style.setProperty('--percent',$('budget').value/5+'%')
}
function updateRules(){
  const {must,skip}=draft
  $('rules').textContent=must.length+skip.length?`必去 ${must.length} · 跳过 ${skip.length}`:'必去与跳过'
}
function syncDraft(){
  const changed=JSON.stringify(readForm())!==JSON.stringify(applied)
  const notice=$('pending')
  if(notice) notice.hidden=!changed
  if($('save')) $('save').parentNode.hidden=changed
}
$('prefs').addEventListener('input',syncDraft)
function chips(){
  $('likes').innerHTML=categories.map((c,i)=>`<button type="button" data-like="${i}" aria-pressed="${draft.likes.includes(c)}">${icon(categoryIcon[i])}${c}</button>`).join('')
}
function showImage(){
  $('upload').innerHTML=draft.image?`${preview?`<img src="${preview}" alt="">`:icon('photo')}已添加参考图 · 点击移除 ${icon('x')}`:`${icon('photo')} 上传参考图，寻找相似风景`
}
function fillForm(config){
  draft=structuredClone(config)
  reading++
  $('upload').disabled=false
  if(preview) URL.revokeObjectURL(preview)
  preview=''
  for(const key of ['start','end','limit','budget','query']) $(key).value=draft[key]
  updateBudget()
  updateRules()
  chips()
  showImage()
}
function readForm(){
  for(const key of ['start','end','query']) draft[key]=$(key).value
  for(const key of ['budget','limit']) draft[key]=Number($(key).value)
  return structuredClone(draft)
}
$('likes').onclick=e=>{
  const b=e.target.closest('[data-like]')
  if(!b) return
  const cat=categories[b.dataset.like]
  draft.likes=draft.likes.includes(cat)?draft.likes.filter(c=>c!==cat):[...draft.likes,cat]
  b.setAttribute('aria-pressed',String(draft.likes.includes(cat)))
  syncDraft()
}
$('budget').oninput=updateBudget
$('upload').onclick=()=>{
  if(!draft.image) return $('file').click()
  if(preview) URL.revokeObjectURL(preview)
  preview=''
  draft.image=null
  showImage()
  syncDraft()
}
async function loadImage(file){
  if(!file) return
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024) return notify('请使用 10 MB 以内的 JPG、PNG 或 WebP 图片')
  const seq=++reading,img=new Image()
  $('upload').disabled=true
  $('upload').textContent='正在分析图片…'
  img.src=URL.createObjectURL(file)
  try{
    await Promise.all([img.decode(),indexed])
    if(seq!==reading) return
    draft.image=feature(img)
    if(preview) URL.revokeObjectURL(preview)
    preview=img.src
    showImage()
    syncDraft()
    notify('参考图已就绪，点击智能规划行程应用')
  }catch{notify('图片读取失败，请换一张图片')}
  finally{
    if(seq===reading){
      $('upload').disabled=false
      showImage()
    }
    if(preview!==img.src) URL.revokeObjectURL(img.src)
  }
}
$('file').onchange=e=>{loadImage(e.target.files[0]);e.target.value=''}
$('upload').ondragover=e=>e.preventDefault()
$('upload').ondrop=e=>{e.preventDefault();loadImage(e.dataTransfer.files[0])}
function editRules(){
  const copy=structuredClone(draft)
  dialog('必去与跳过',`<p>必去地点必须排进行程，跳过的地点不会入选。</p>
    <input id="ruleSearch" type="search" placeholder="搜索名称、类别或玩法" aria-label="查找地点">
    <div class="ruleList">`+POI.map(p=>`
    <div class="rule row"><span>${p.name}<small>${p.area} · ${price(p)}</small></span>
    <select aria-label="${p.name}" data-rule="${p.id}">
    <option value="">不限</option><option value="must" ${copy.must.includes(p.id)?'selected':''}>必去</option>
    <option value="skip" ${copy.skip.includes(p.id)?'selected':''}>跳过</option></select></div>`).join('')+'<p hidden id="noRules">没有找到相关地点</p></div><button class="primary" id="confirmRules">确认选择</button>')
  $('ruleSearch').oninput=()=>{
    const rows=document.querySelectorAll('.ruleList .rule')
    rows.forEach((el,i)=>el.hidden=!matchesPlace(POI[i],$('ruleSearch').value))
    $('noRules').hidden=Array.from(rows).some(el=>!el.hidden)
    $('noRules').parentElement.scrollTop=0
  }
  $('confirmRules').onclick=()=>{
    for(const k of ['must','skip']) draft[k]=Array.from(document.querySelectorAll('[data-rule]')).filter(el=>el.value===k).map(el=>Number(el.dataset.rule))
    updateRules()
    syncDraft()
    $('modal').close()
  }
}
$('rules').onclick=editRules

const storageKey='mantu.suzhou.1'
function saved(){
  try{
    const items=JSON.parse(localStorage.getItem(storageKey)||'[]')
    for(const {config} of items) config.likes=config.likes.map(c=>c==='休闲品茗'?'休闲茶咖':c)
    return items
  }catch{return []}
}
function writeSaved(items){
  try{ localStorage.setItem(storageKey,JSON.stringify(items));return true }
  catch{notify('浏览器无法保存数据，请导出行程单');return false}
}
function save(){
  const items=saved()
  if(items.some(item=>JSON.stringify(item.config)===JSON.stringify(applied))) return notify('该行程已保存在「我的行程」')
  items.unshift({config:applied,date:new Date().toLocaleString('zh-CN',{hour12:false})})
  if(writeSaved(items)) notify('已保存到「我的行程」')
}
function exportPlan(){
  const lines=['漫途 · 苏州一日游',summary(), '']
  for(const [i,s] of result.stops.entries()){
    const p=POI[s.id]
    if(i) lines.push(`↓ ${s.trip.mode} ${s.trip.time} 分钟（¥${s.trip.cost}）`)
    if(s.wait) lines.push(`等候 ${s.wait} 分钟`)
    lines.push(`${i+1}. ${fmt(s.enter)}–${fmt(s.finish)}  ${p.name}  ${price(p)}`,p.desc,'')
  }
  lines.push('以上为模拟数据。费用仅含所列站点及站间交通，出行前请核实实际信息。')
  const link=document.createElement('a')
  link.href='data:text/plain;charset=utf-8,'+encodeURIComponent('\ufeff'+lines.join('\r\n'))
  link.download='漫途-苏州一日游.txt'
  link.click()

}
function summary(){
  return `${result.stops.length} 站 · ${applied.start}–${fmt(result.finish)} · 交通 ${result.travel} 分钟 · 人均 ¥${result.cost}`
}
function stats(){
  const items=[['pin','游览地点',result.stops.length+' 站'],['time','行程用时',duration(result.finish-minutes(applied.start))],['bus','交通用时',result.travel+'分钟'],['wallet','预计花费','¥'+result.cost]]
  return '<div class="stats">'+items.map(([key,label,value])=>`<div>${icon(key)}<div><small>${label}</small><strong>${value}</strong></div></div>`).join('')+'</div>'
}
function timeline(){
  return '<div class="timeline">'+result.stops.map((s,i)=>{
    const p=POI[s.id]
    const trip=i?`${icon(s.trip.cost?'bus':'walk')}${s.trip.mode}约 ${s.trip.time} 分钟${s.trip.cost?' · ¥'+s.trip.cost:''}`:''
    return `${i||s.wait?`<div class="connection">${trip}${s.wait?' 等候 '+s.wait+' 分钟':''}</div>`:''}
      <button class="stop" data-id="${s.id}">
      <span class="number">${i+1}</span>
      <span class="when"><b>${fmt(s.enter)}</b><small>${fmt(s.finish)}</small></span>
      ${photo(s.id)}
      <div class="details"><div class="name">${p.name} ${tag(p)}${applied.must.includes(p.id)?'<span class="tag">必去</span>':''}</div>
      <p>${p.desc}</p>
      <div class="meta">${icon('time')}${duration(p.duration)}<em></em>${icon('ticket')}${price(p)}</div></div>${icon('arrow')}</button>`
  }).join('')+'</div>'
}
function mapView(){
  const points=result.stops.map(s=>POI[s.id])
  const scale=(axis,max)=> {
    const vals=points.map(p=>p[axis]),min=Math.min(...vals),delta=Math.max(...vals)-min
    return v=>delta?50+(v-min)/delta*(max-100):max/2
  }
  const x=scale('x',720),y=scale('y',320)
  const coords=points.map(p=>[x(p.x),y(p.y)])
  // Separate nearby markers at this display scale.
  coords.forEach((c,i)=>{
    const offsets=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7]
    for(const offset of offsets){
      const pos=c[0]+offset*45
      if(pos<22||pos>698) continue
      if(coords.slice(0,i).every(d=>Math.hypot(pos-d[0],c[1]-d[1])>=42)){
        c[0]=pos
        break
      }
    }
  })
  return `<div class="diagram"><svg viewBox="0 0 720 320" role="img" aria-label="路线示意图">
    <polyline points="${coords.map(c=>c.join(',')).join(' ')}" stroke="#16816b" fill="none" stroke-width="4" stroke-dasharray="7 4"/>
    ${coords.map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="19" fill="#157763" stroke="white" stroke-width="3"/><text x="${a}" y="${b+6}" text-anchor="middle" font-size="18" fill="white">${i+1}</text>`).join('')}
    </svg>示意坐标，仅展示站点相对位置与顺序，不能用于导航</div>
    <div class="legend">${points.map((p,i)=>`<button data-id="${p.id}"><b>${i+1}</b>${p.name}</button>`).join('')}</div>`
}
function renderResult(){
  $('results').innerHTML=`<div class="row heading"><h2>${icon('route')}推荐行程</h2>
  <button form="prefs" id="pending" class="outline link" hidden>${icon('rotate')}应用偏好更改</button>
  ${result.error?'':`<div class="actions"><button id="save" class="outline">${icon('save')}保存行程</button>
  <button class="outline" id="export">${icon('download')}导出</button></div>`}</div>
  ${result.error?`<div class="empty">${icon('filter')}<h3>暂时无法安排行程</h3><p>${result.error}</p></div>`:
  stats()+`<div class="views">
  <button data-mode="list" aria-pressed="${mode==='list'}">${icon('list')}行程时间轴</button>
  <button data-mode="map" aria-pressed="${mode==='map'}">${icon('map')}路线示意图</button>
  </div>${mode==='list'?timeline():mapView()}
  <div class="remark">费用含所列站点及站间交通 · 均为模拟数据</div>`}`
  if(!result.error){
    $('save').onclick=save
    $('export').onclick=exportPlan
  }
  syncDraft()
}
function generate(){
  applied=readForm()
  ranked=rank(applied,features)
  result=plan(applied,ranked)
  renderResult()
}
$('prefs').onsubmit=e=>{
  e.preventDefault()
  if($('upload').disabled) return notify('请等待图片分析完成')
  generate()
  if(!result.error) notify('已更新行程，共 '+result.stops.length+' 站')
  if(window.innerWidth<821) $('results').scrollIntoView({behavior:'smooth'})
}
$('reset').onclick=()=>{fillForm(defaults());mode='list';generate();notify('已恢复默认行程')}
$('results').onclick=e=>{
  const btn=e.target.closest('[data-mode]')
  if(btn){mode=btn.dataset.mode;renderResult()}
}
function details(id,explore){
  const conf=explore?readForm():applied
  const p=(explore?rank(conf,features):ranked).find(p=>p.id===id)
  const pct=v=>Math.round(v*100)+'%'
  dialog(p.name,`${photo(id)}<p>${p.area} · ${p.desc}</p>
    <div class="row">${tag(p)} <span>${fmt(p.open)}–${fmt(p.close)} · ${duration(p.duration)} · ${price(p)}</span></div>
    <h3>匹配依据</h3><p>兴趣偏好${p.interest?'命中':'未命中'} · 文字${conf.query.trim()?'匹配度 '+pct(p.text):'未设置'} · 图片${conf.image?'相似度 '+pct(p.similarity):'未设置'}</p>
    <p>综合得分 ${(p.score*100).toFixed(1)} / 100，包含示例推荐权重。行程还会考虑类别多样性、交通和等候时间。</p>
    <div class="choices">${[['must','必去'],['skip','跳过']].map(([k,t])=>`<button class="outline" data-set="${k}">${draft[k].includes(id)?'取消'+t:'设为'+t}</button>`).join('')}</div>`)
  document.querySelectorAll('[data-set]').forEach(btn=>btn.onclick=()=>{
    const key=btn.dataset.set,remove=draft[key].includes(id)
    for(const k of ['must','skip']) draft[k]=draft[k].filter(v=>v!==id)
    if(!remove) draft[key].push(id)
    $('modal').close()
    updateRules()
    syncDraft()
    if(explore) filterExplore()
    notify('偏好已更新，请点击智能规划行程应用')
  })
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('[data-id]')
  if(btn) details(Number(btn.dataset.id),location.hash==='#explore')
})
function matchesPlace(p,query){
  const text=[p.name,p.category,p.area,p.keywords,p.desc].join(' ').toLowerCase()
  return query.trim().toLowerCase().split(/\s+/).every(word=>text.includes(word))
}
function filterExplore(){
  const list=rank(readForm(),features).filter(p=>
    (!$('area').value||$('area').value===p.area)&&
    (!$('kind').value||$('kind').value===p.category)&&
    (!$('freeOnly').checked||p.cost===0)&&matchesPlace(p,$('search').value))
  $('total').textContent=`共 ${list.length} 处`
  $('tiles').innerHTML=list.map(p=>`<button class="tile" data-id="${p.id}">${photo(p.id)}
      <div class="row"><b>${p.name}</b>${tag(p)}</div>
      <small>${p.area} · ${price(p)} · ${duration(p.duration)} · ${draft.must.includes(p.id)?'必去':draft.skip.includes(p.id)?'跳过':'匹配 '+Math.round(p.score*100)+' 分'}</small>
    </button>`).join('')||'<p>没有符合条件的地点，请调整筛选条件。</p>'
}
function renderExplore(){
  const options=list=>list.map(v=>`<option>${v}</option>`).join('')
  $('exploreView').innerHTML=`<div class="row"><h2>景点探索</h2><a class="link" href="#plan">返回规划 →</a></div>
    <p>按图文和兴趣匹配度排序。筛选仅用于浏览，点击地点可设置必去或跳过。</p>
    <div class="filters" id="filters">
      <input id="search" type="search" aria-label="搜索景点" placeholder="搜地点或玩法，如古镇、亲子、雨天">
      <select id="area" aria-label="游览片区"><option value="">全部片区</option>${options(Object.keys(areas))}</select>
      <select id="kind" aria-label="游览类别"><option value="">全部类别</option>${options(categories)}</select>
      <label><input id="freeOnly" type="checkbox"> 只看免费</label>
      <button id="clearFilters" class="plain">${icon('rotate')}清空筛选</button>
      <span id="total" aria-live="polite"></span>
    </div>
    <div id="tiles" class="grid"></div>`
  $('filters').oninput=filterExplore
  $('clearFilters').onclick=()=>{
    $('search').value=$('area').value=$('kind').value=''
    $('freeOnly').checked=false
    filterExplore()
  }
  filterExplore()
}
function renderSaved(){
  const items=saved()
  $('savedView').innerHTML='<h2>我的行程</h2>'+(items.length?items.map(({config,date},i)=>{
    const r=plan(config,rank(config,features))
    return `<div class="saved"><div><b>${r.stops.map(s=>POI[s.id].name).join(' → ')}</b>
      <p>${config.start}–${fmt(r.finish)} · ¥${r.cost} · 保存于 ${date}</p></div>
      <div class="actions"><button class="outline" data-open="${i}">查看</button><button class="plain" data-remove="${i}">删除</button></div></div>`
  }).join(''):'<div class="empty">还没有保存的行程。<a href="#plan" class="link">去规划</a></div>')
  $('savedView').onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn) return
    if(btn.dataset.open!==undefined){
      fillForm(items[btn.dataset.open].config)
      mode='list'; generate(); location.hash='plan'
    }else if(confirm('确定删除这份本地行程吗？')){
      items.splice(Number(btn.dataset.remove),1)
      if(writeSaved(items)) renderSaved()
    }
  }
}
async function navigate(){
  const view=['#explore','#saved'].includes(location.hash)?location.hash.slice(1):'plan'
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('current',a.hash==='#'+view))
  for(const name of ['plan','explore','saved']) $(name+'View').hidden=view!==name
  if(view==='explore') renderExplore()
  if(view==='saved'){await indexed;renderSaved()}
  window.scrollTo(0,0)
}
window.addEventListener('hashchange',navigate)
fillForm(defaults())
generate()
navigate()
