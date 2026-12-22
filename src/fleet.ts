import { storage } from './progress'
export const fleet = [
  {
    name: '小汽车',
    english: 'Car',
    paint: 0,
    fact: '小汽车，带着全家去旅行。',
  },
  {
    name: '消防车',
    english: 'Fire truck',
    paint: 6,
    fact: '消防车有长长的梯子。',
  },
  {
    name: '救护车',
    english: 'Ambulance',
    paint: 7,
    fact: '救护车送病人去医院。',
  },
  {
    name: '货车',
    english: 'Truck',
    paint: 3,
    fact: '货车的车厢可以装好多箱子。',
  },
  {
    name: '拖拉机',
    english: 'Tractor',
    paint: 2,
    fact: '拖拉机有两个大大的后轮。',
  },
  {
    name: '出租车',
    english: 'Taxi',
    paint: 1,
    fact: '电动出租车充好电，亮起顶灯接客人。',
  },
  {
    name: '公交车',
    english: 'Bus',
    paint: 2,
    fact: '电动公交车到站啦，打开车门接乘客。',
  },
  {
    name: '吊车',
    english: 'Crane truck',
    paint: 1,
    fact: '吊车伸起长臂，把重物吊起来。',
  },
  {
    name: '警车',
    english: 'Police car',
    paint: 7,
    fact: '警车亮起红蓝警灯，出发巡逻。',
  },
  {
    name: '水泥搅拌车',
    english: 'Concrete mixer',
    paint: 0,
    fact: '水泥搅拌车的滚筒转呀转，搅拌混凝土。',
  },
  {
    name: '推土机',
    english: 'Bulldozer',
    paint: 1,
    fact: '推土机用大铲子把土推平。',
  },
  {
    name: '自卸车',
    english: 'Dump truck',
    paint: 3,
    fact: '自卸车把车斗抬起来，倒出沙子。',
  },
  {
    name: '压路机',
    english: 'Road roller',
    paint: 0,
    fact: '压路机用大滚轮把路压平。',
  },
  {
    name: '挖掘机',
    english: 'Excavator',
    paint: 1,
    fact: '挖掘机弯一弯手臂，用铲斗挖土。',
  },
  {
    name: '校车',
    english: 'School bus',
    paint: 1,
    fact: '校车打开车门，接小朋友上学。',
  },
  {
    name: '洒水车',
    english: 'Water truck',
    paint: 3,
    fact: '洒水车喷出小水花，把道路洗干净。',
  },
  {
    name: '垃圾车',
    english: 'Garbage truck',
    paint: 2,
    fact: '垃圾车打开后盖，收集垃圾。',
  },
  {
    name: '赛车',
    english: 'Race car',
    paint: 6,
    fact: '赛车有大大的尾翼，车轮转得快。',
  },
  {
    name: '救援拖车',
    english: 'Tow truck',
    paint: 1,
    fact: '拖臂抬起来，托住坏掉的小汽车。',
  },
  {
    name: '快递车',
    english: 'Delivery van',
    paint: 4,
    fact: '电动快递车打开后门，把包裹送到家。',
  },
  {
    name: '动物救援车',
    english: 'Animal rescue van',
    paint: 2,
    fact: '放下小坡道，让小动物走上车。',
  },
]
export const garages = [
  { title: '城市出行', icon: '🚌', ids: [6, 14, 0, 5, 3, 17] },
  { title: '工程车', icon: '🚧', ids: [7, 9, 10, 13, 11, 12] },
  { title: '小镇帮手', icon: '🚓', ids: [8, 1, 2, 15, 16, 4] },
  { title: '专用车', icon: '📦', ids: [18, 19, 20] },
]
export const palette = [
  '#ff5b28',
  '#ffbb00',
  '#32c48a',
  '#279aff',
  '#a578fc',
  '#ff78ad',
  '#e62532',
  '#f6f7fc',
]
export function colorKey(id: number) {
  return id === 0 ? 'color' : 'color-' + id
}
export function paintIndex(id: number) {
  const index = palette.indexOf(storage.getItem(colorKey(id)) || '')
  return index < 0 ? fleet[id].paint : index
}

export const finishes = {
  roof: ['#fff6d7', ...palette],
  badge: ['星星', '爱心', '闪电', '无贴纸'],
  hub: ['#ffae14', '#ff4769', '#32c48a', '#2786ff', '#a578fc', '#24354a'],
}
export type Finish = keyof typeof finishes
export function finishIndex(id: number, part: Finish) {
  const index = Number(storage.getItem(`toy-${id}-${part}`))
  return Number.isInteger(index) && index >= 0 && index < finishes[part].length
    ? index
    : 0
}
export function saveFinish(id: number, part: Finish, index: number) {
  storage.setItem(`toy-${id}-${part}`, String(index))
}
