// Coordinates in kilometres on a local schematic grid. All travel data is illustrative.
const places = [
  ["拙政园","古典园林","沿荷塘穿过亭台曲廊，欣赏江南园林的借景之美。","荷花 莲花 山水 摄影 拍照 自然 花园 亭子 水景",80,105,"07:30","17:30",5.25,2.3,1],
  ["苏州博物馆","人文历史","在白墙与几何光影之间，细看吴地文物与现代建筑。","苏博 贝聿铭 建筑 文化 展览 室内 艺术 历史 拍照",0,90,"09:00","17:00",5,2.45,.98],
  ["平江路","水乡古街","沿着河巷慢慢走，看摇橹船从粉墙黛瓦间穿过。","小桥流水 古镇 水乡 老街 散步 美食 运河 游船 摄影 漫步",0,90,"08:00","21:00",5.48,3.55,.99],
  ["山塘街","水乡古街","沿河逛七里山塘，傍晚看红灯笼与石桥倒映水中。","七里山塘 夜景 水乡 老街 拍照 灯光 古镇 夜游 游船",0,90,"10:00","22:00",2.18,3.05,.96],
  ["虎丘","人文历史","登上虎丘山，探访云岩寺塔与剑池的历史故事。","虎丘山 斜塔 古迹 爬山 自然 风光 寺庙 登山",70,105,"07:30","17:30",1,1,.87],
  ["观前街 · 苏式小笼","苏式美食","在观前街歇歇脚，尝一笼皮薄汤鲜的苏式小笼包。","午饭 吃饭 美食 小吃 早茶 点心 汤包 午餐 餐厅",35,55,"10:30","19:00",4.8,3.71,.93],
  ["狮子林","古典园林","穿行太湖石假山迷宫，从不同角度看石峰与水榭。","假山 石头 亲子 自然 园林 花园 趣味",40,75,"08:00","17:00",5.22,2.79,.83],
  ["留园","古典园林","循着长廊与月洞门，寻找窗框里的四季风景。","红枫 花园 枫叶 古建筑 摄影 拍照 庭院",55,90,"07:30","17:00",1.65,3.2,.89],
  ["寒山寺","人文历史","沿着明黄院墙走进古刹，在塔影下静听钟声。","寺庙 祈福 佛教 历史 古迹 古塔 枫桥",20,75,"07:30","17:00",.3,3.7,.82],
  ["金鸡湖","城市夜景","沿湖边步道欣赏日落与东方之门的城市天际线。","湖景 傍晚 看夜景 摩天楼 地标 现代 建筑 自然 散步 拍照",0,90,"08:00","22:00",10,4.2,.89],
  ["平江茶馆","休闲茶咖","在临水的茶馆坐一会儿，品一杯清香的碧螺春。","喝茶 茶楼 茶文化 休息 放松 休闲 安静 慢生活 下午茶",48,60,"10:00","20:30",5.64,4.09,.79],
  ["石路 · 苏式汤面","苏式美食","点一碗细面配焖肉浇头，尝尝苏式红汤的鲜甜。","吃饭 美食 小吃 午餐 面条 晚饭 餐厅 晚餐",28,45,"08:00","20:00",2.46,3.58,.8],
  ["网师园","古典园林","绕着彩霞池走一圈，从亭子里看水面上的倒影。","江南 园林 水景 松树 庭院 摄影 小众",40,75,"08:00","17:00",5.39,5.41,.88],
  ["沧浪亭","古典园林","沿复廊慢走，透过漏窗看竹影和园外的水。","竹林 廊桥 漏窗 清静 散步 园林",20,60,"08:00","17:00",4.55,5.76,.84],
  ["耦园","古典园林","穿过宅院去看黄石假山，再到河边的小巷散步。","藕园 情侣 小众 水巷 宅院 假山",25,65,"08:00","17:00",6.04,3.35,.84],
  ["盘门景区","人文历史","沿城墙俯瞰水陆城门，在古运河边看桥与塔。","盘门三景 古城墙 瑞光塔 吴门桥 古迹 建筑",40,90,"08:00","17:30",3.21,6.1,.87],
  ["北寺塔","人文历史","到报恩寺院里仰望层层飞檐，找一处树影拍塔。","报恩寺 古塔 寺庙 祈福 摄影",0,45,"08:30","17:00",4.02,2.34,.78],
  ["苏州丝绸博物馆","艺术展览","从蚕丝看到织机，近距离欣赏织物上的细密纹样。","丝博 非遗 丝绸 工艺 亲子 雨天 室内 研学",0,75,"09:00","17:00",3.77,2.16,.88],
  ["中国苏州评弹博物馆","艺术展览","看看三弦和琵琶，了解苏州说书人的故事。","评弹 曲艺 吴语 音乐 非遗 文化 雨天 室内",0,55,"09:00","16:30",5.84,3.77,.86],
  ["本色美术馆","艺术展览","在临水的砖墙建筑间看当代艺术，寻找光影变化。","看展 艺术 建筑 摄影 拍照 文艺 室内",60,100,"10:00","17:30",8.5,10.6,.82],
  ["诚品生活苏州","艺术展览","沿大阶梯走进书店，挑本书，再逛逛设计小店。","诚品书店 阅读 文创 设计 购物 文艺 亲子 室内 雨天",0,90,"10:00","21:30",12.8,4.04,.87],
  ["双塔市集 · 苏式糕团","苏式美食","逛一圈市集，挑几块软糯的时令糕团当点心。","双塔菜场 早饭 早餐 糕点 桂花 甜食 小吃 地道",18,45,"07:30","18:00",5.67,4.54,.86],
  ["十全街 · 咖啡馆","休闲茶咖","在沿街咖啡馆歇脚，隔着窗看老街上的人来人往。","咖啡 甜品 下午茶 休息 文艺 小店 慢生活",38,55,"10:00","20:30",5.18,5.17,.82],
  ["李公堤","城市夜景","傍晚沿堤散步，等桥灯亮起，看湖面的光影。","金鸡湖 夕阳 落日 夜游 夜景 约会 湖景 散步",0,75,"08:00","22:30",10.89,6.15,.85],
  ["同里古镇","水乡古街","从三桥走到退思园，沿河寻找树荫下的茶座。","吴江 古镇 摇橹船 园林 小桥流水 老街 游船",100,180,"08:00","17:30",16,20,.92],
  ["周庄古镇","水乡古街","从双桥边的石阶走进水巷，看枕河人家与往来小船。","昆山 双桥 摇橹船 沈厅 水乡 夜游 游船 摄影",100,210,"08:00","20:30",31,26,.94],
  ["甪直古镇","水乡古街","沿河寻找各式古桥，穿过小巷去看看保圣寺。","陆直 luzhi 古桥 吴中 水乡 保圣寺 游船 小众",55,150,"08:00","17:00",26,12,.84],
  ["木渎古镇","水乡古街","沿山塘街逛传统店铺，转入严家花园赏景。","木渎 古镇 老街 园林 香溪 严家花园",60,135,"08:30","17:00",-7.5,8.2,.87],
  ["天平山","自然风光","顺着山脚池塘走进枫林，秋天适合看红叶。","红枫 秋色 赏枫 枫叶 徒步 爬山 登山 户外 森林",30,135,"08:00","17:00",-9.5,6.5,.9],
  ["灵岩山","自然风光","循石阶穿过林荫，登高望向山下的木渎。","徒步 登山 爬山 运动 寺庙 户外 山林",0,115,"07:00","17:00",-8.86,8.04,.84],
  ["太湖湖滨国家湿地公园","自然风光","沿着木栈道走进芦苇丛，停下来听风看太湖。","湖景 太湖湿地 观鸟 徒步 栈桥 户外 亲子 散步",0,120,"08:00","18:00",-13.5,18.6,.89],
  ["上方山森林动物世界","亲子游乐","沿林间游线观察动物，给孩子留出慢慢看的时间。","苏州动物园 亲子 遛娃 儿童 长颈鹿 家庭 科普",60,180,"09:00","17:00",-.62,11.1,.9],
  ["苏州乐园森林世界","亲子游乐","在山林间体验游乐设施，按喜好选择过山车或亲子项目。","游乐园 主题乐园 过山车 娱乐 遛娃 亲子 刺激",190,240,"09:00","18:00",-9.4,-3.8,.89],
  ["吴文化博物馆","人文历史","从考古发现与器物细节中，了解吴地先民的生活。","吴中 文物 青铜器 考古 博物馆 研学 雨天 室内 亲子",0,90,"09:00","17:00",6.6,15.3,.86],
  ["苏州御窑金砖博物馆","艺术展览","穿过砖砌的拱廊，了解一块金砖从取土到烧制的工序。","相城 建筑 非遗 工艺 砖窑 展览 摄影 室内 亲子",0,90,"09:00","17:00",3.31,-2.34,.86],
  ["独墅湖白鹭园","自然风光","沿湖岸草地散步，在日落前寻找水鸟的身影。","白鹭园公园 教堂 草坪 野餐 湖景 日落 观鸟 户外 拍照",0,75,"07:00","21:00",13.2,10.2,.84]
]
// Browsing areas are travel clusters, not administrative boundaries.
const areas={
  '古城东线':[0,1,2,5,6,10,14,18,21],
  '古城南线':[12,13,15,22],
  '城西与城北':[3,4,7,8,11,16,17,34],
  '金鸡湖与独墅湖':[9,20,23,35],
  '木渎与太湖':[27,28,29,30],
  '水乡古镇':[24,25,26],
  '城南与新区':[19,31,32,33]
}
const minutes = s => Number(s.slice(0,2))*60 + Number(s.slice(3))
const fmt = m => [Math.floor(m/60),m%60].map(v=>String(v).padStart(2,'0')).join(':')
const POI = places.map(([name,category,desc,keywords,cost,duration,open,close,x,y,prior],id)=>({
  id,name,category,desc,keywords,cost,duration,open:minutes(open),close:minutes(close),x,y,prior,
  area:Object.keys(areas).find(key=>areas[key].includes(id))
}))
const categories = [...new Set(POI.map(p=>p.category))]
const defaults = () => ({start:'09:00',end:'18:00',budget:200,limit:5,likes:categories.slice(0,4),query:'',must:[],skip:[],image:null})

// Spatial RGB histogram and gradient orientation, computed from a 64 x 64 canvas.
function visual(pixels) {
  const hist = Array(5*64+8).fill(0)
  const gray = i => (pixels[i]*.3+pixels[i+1]*.59+pixels[i+2]*.11)
  for(let y=0;y<64;y++) for(let x=0;x<64;x++){
    const i=(y*64+x)*4
    const color=(pixels[i]>>6)*16+(pixels[i+1]>>6)*4+(pixels[i+2]>>6)
    hist[color]++
    hist[(1+(x>>5)+2*(y>>5))*64+color]++
    if(x<63 && y<63){
      const dx=gray(i+4)-gray(i), dy=gray(i+256)-gray(i)
      hist[320+Math.floor((Math.atan2(dy,dx)+Math.PI)*8/Math.PI)%8]+=Math.hypot(dx,dy)
    }
  }
  for (let k=0;k<=320;k+=64) {
    const sum=hist.slice(k,k+64).reduce((a,b)=>a+b,0)||1
    const weight=k===0 ? .55 : .09
    for(let i=k;i<Math.min(k+64,hist.length);i++) hist[i]=Math.sqrt(hist[i]/sum*weight)
  }
  const norm=Math.hypot(...hist)
  return hist.map(v=>v/norm)
}
function matchText(input,p){
  const doc=p.name+p.category+p.keywords+p.desc
  const terms=input.trim().split(/[\s，。、；,！？]+/).filter(Boolean)
  let hits=0, count=0
  for (const term of terms){
    if(term.includes(p.name)) return 1
    const n=Math.min(2,term.length)
    for(let i=0;i<=term.length-n;i++){
      count++
      if(doc.includes(term.slice(i,i+n))) hits++
    }
  }
  return Math.min(1,2.5*hits/(count||1))
}
function rank(config,features=[]){
  const {query,likes,image}=config
  const name=query.trim()
  const exact=POI.find(p=>p.name===name)
  const named=name.length>=3 && POI.some(p=>p.name.includes(name))
  const scored=POI.map(p=>({
    ...p,text:exact?Number(p.id===exact.id):named?Number(p.name.includes(name)):matchText(query,p),
    interest:Number(likes.includes(p.category)),
    similarity:image?Math.min(1,features[p.id].reduce((s,v,i)=>s+v*image[i],0)):0
  }))
  const useText=scored.some(p=>p.text>0)
  const weight=.18+(likes.length ? .26 : 0)+(useText ? .46 : 0)+(image ? .46 : 0)
  for(const p of scored) {
    p.score=(.18*p.prior+.26*p.interest+.46*p.text+.46*p.similarity**3)/weight
  }
  return scored.sort((a,b)=>b.score-a.score)
}

function transfer(a,b){
  if(!a) return {time:0,cost:0,mode:'起点'}
  const km=Math.hypot(a.x-b.x,a.y-b.y)*1.25
  return km<=1.5 ? {time:Math.ceil(14*km),cost:0,mode:'步行'} :
    {time:Math.ceil(12+3.5*km),cost:3,mode:'公交'}
}
const trips=POI.map(a=>POI.map(b=>transfer(a,b)))
const minTrip=trips.map((row,i)=>Math.min(...row.map((t,j)=>j===i?Infinity:t.time)))
// Exact branch-and-bound over ordered subsets. Earliest entry dominates later entry.
function plan(config,ranked){
  const {budget,limit,must,skip}=config
  const start=minutes(config.start),end=minutes(config.end)
  if(end<=start) return {error:'结束时间需晚于出发时间，请选择同一天内的时间段。'}
  if(must.length>limit) return {error:'必去地点超过站数上限，请提高上限或减少必去地点。'}
  if(must.some(i=>skip.includes(i))) return {error:'同一地点不能同时设为必去和跳过。'}
  const required=must.map(i=>POI[i])
  if(required.reduce((s,p)=>s+p.cost,0)>budget) return {error:'必去地点的费用已超过预算，请提高预算或减少必去地点。'}
  for(const p of required){
    if(Math.max(p.open,start)+p.duration>Math.min(end,p.close))
      return {error:p.name+' 在所选时段内无法完成游览，请调整时间或取消必去。'}
  }
  const list=ranked.filter(p=>!skip.includes(p.id)&&p.cost<=budget&&
    Math.max(start,p.open)+p.duration<=Math.min(end,p.close))
  const optional=list.filter(p=>!must.includes(p.id))
    .sort((a,b)=>(b.score-.004*minTrip[b.id])-(a.score-.004*minTrip[a.id]))
  const shortest=optional.map(p=>p.duration+minTrip[p.id]).sort((a,b)=>a-b)
  const minimumTime=[0]
  for(const t of shortest) minimumTime.push(minimumTime.at(-1)+t)
  const requiredScored=list.filter(p=>must.includes(p.id))
  const categoryBit=POI.map(p=>1<<categories.indexOf(p.category))
  const gains=new Float64Array(limit)
  const path=[], used=new Set(), seen=new Set()
  let best=null, explored=0
  function visit(last,time,cost,value,missing,travel,wait) {
    explored++
    if(path.length && !missing && (!best||value>best.value+1e-8||
        (Math.abs(value-best.value)<1e-8 && time<best.finish))){
      best={stops:path.slice(),cost,value,finish:time,travel,wait}
    }
    const left=limit-path.length
    if(!left || missing>left) return
    if(last){
      // Reserve the cost, time and slots of all missing mandatory stops.
      let upper=value,remaining=end-time,spare=budget-cost,mask=0
      for(const s of path) mask|=categoryBit[s.id]
      for(const p of requiredScored) if(!used.has(p.id)){
        const t=minTrip[p.id],bit=categoryBit[p.id]
        if(time+t+p.duration>p.close) return
        spare-=p.cost
        remaining-=t+p.duration
        upper+=p.score-.004*t+(mask&bit?0:.17)
        mask|=bit
      }
      if(remaining<0||spare<0) return
      let slots=Math.min(left-missing,shortest.length)
      while(slots && minimumTime[slots]>remaining) slots--
      if(!slots&&!missing) return
      if(best && slots){
        // Each unseen category can earn its bonus once. Assign it to the
        // highest optimistic gain in that category, then take the top slots.
        gains.fill(0,0,slots)
        for(const p of optional){
          if(used.has(p.id)||p.cost>spare||p.duration+minTrip[p.id]>remaining||
            time+minTrip[p.id]+p.duration>p.close) continue
          const base=p.score-.004*minTrip[p.id]
          if(base+.17<=gains[slots-1]) break
          const bit=categoryBit[p.id],gain=base+(mask&bit?0:.17)
          mask|=bit
          if(gain<=gains[slots-1]) continue
          let i=slots-1
          while(i>0 && gains[i-1]<gain){gains[i]=gains[i-1];i--}
          gains[i]=gain
        }
        for(let i=0;i<slots;i++) upper+=gains[i]
      }
      if(best && upper<best.value-1e-8) return
    }
    for(const p of list){
      if(used.has(p.id)) continue
      const needed=must.includes(p.id)
      if(left===missing && !needed) continue
      const trip=last?trips[last.id][p.id]:transfer(null,p)
      const total=cost+p.cost+trip.cost
      if(total>budget) continue
      const arrive=time+trip.time, enter=Math.max(arrive,p.open), finish=enter+p.duration
      if(finish>end || finish>p.close) continue
      const fresh=!seen.has(p.category)
      const gain=p.score+(fresh ? .17 : 0)-.004*trip.time-.002*(enter-arrive)
      path.push({id:p.id,enter,finish,trip,wait:enter-arrive})
      used.add(p.id)
      seen.add(p.category)
      visit(p,finish,total,value+gain,missing-Number(needed),travel+trip.time,wait+enter-arrive)
      path.pop()
      used.delete(p.id)
      if(fresh) seen.delete(p.category)
    }
  }
  visit(null,start,0,0,must.length,0,0)
  if(!best) return {error:'没有符合全部条件的路线。请延长游览时段、增加预算或放宽地点限制。'}
  return {...best,explored}
}
if(typeof module!=='undefined') module.exports={POI,defaults,visual,rank,plan,minutes,transfer}
