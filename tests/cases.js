const {seed}=require('../lib/catalog')
const places=seed.map((p,i)=>({...p,id:i+1}))
const standard={city:'苏州',date:'2027-03-02',days:2,people:2,mode:'智能',pace:'标准',start:'09:00',end:'18:00',
  limit:4,budget:1800,tickets:800,transit:400,hotel:320,food:90,weather:'自动',
  likes:['历史文化','摄影打卡'],must:[],skip:[],favorites:[],requests:{}}
const cases=[
  standard,
  {...standard,city:'杭州',days:3,budget:2100,likes:['亲子娱乐','自然风光'],pace:'休闲'},
  {...standard,days:1,budget:0,food:0,people:1,mode:'步行',likes:['免费景点']},
  {...standard,city:'杭州',days:2,weather:'雨天',likes:['室内场馆'],people:3,budget:1050},
  {...standard,days:4,likes:['美食体验'],mode:'公交',pace:'紧凑',limit:6,budget:3400},
  {...standard,days:1,date:'2027-03-01',must:[2]}
]
module.exports={places,standard,cases}
