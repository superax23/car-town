import { actionArt } from './actionArt'
import { passenger } from './passengers'
import { storage } from './progress'

export const cityTasks = [
  'bus',
  'taxi',
  'parcel',
  'school',
  'garbage',
  'sprinkle',
] as const
export const rescueTasks = ['fire', 'medic', 'police', 'tow', 'lost'] as const
type Task = (typeof cityTasks)[number] | (typeof rescueTasks)[number]
const prefix = 'car-town:v1:result:'
const animals = ['🐰', '🐻', '🐱', '🐶']
const names = ['小兔', '小熊', '小猫', '小狗']
const drawing = (shape: string) =>
  `<svg aria-hidden="true" viewBox="0 0 48 48" stroke="#264667" stroke-width="2.4" stroke-linejoin="round">${shape}</svg>`
const flowers =
  drawing(`<path d="M14 43V20M32 43V14" stroke="#20935b" stroke-width="4"/>
<path d="M23 44Q3 45 3 30Q20 28 23 44Q28 27 45 29Q44 44 23 44" fill="#59cd68"/>
<circle cx="32" cy="14" r="11" fill="#ff6682"/><circle cx="14" cy="20" r="10" fill="#ffb821"/>
<circle cx="32" cy="14" r="4" fill="white"/><circle cx="14" cy="20" r="4" fill="white"/>`)
const bins =
  drawing(`<path fill="#37cc91" d="M4 15H24L22 41H6Z"/><path fill="#5fbfff" d="M24 15H44L42 41H26Z"/>
<path fill="#344962" d="M2 10H23V16H2ZM25 10H46V16H25Z"/><path stroke="white" stroke-width="4" d="M14 21V33M34 21V33"/>`)
const parking =
  drawing(`<rect x="4" y="4" width="40" height="40" rx="9" fill="#247cd9"/>
<path d="M18 37V12H26A8 8 0 0 1 26 28H18" stroke="white" stroke-width="5" fill="none"/>`)
const park =
  drawing(`<path d="M13 45L24 19L35 45" fill="none"/><circle cx="24" cy="20" r="16" fill="#d6f6ff"/>
<path d="M8 20H40M24 4V36" stroke="#ed7047"/>
<g fill="#ffbe33"><circle cx="24" cy="5" r="4"/><circle cx="40" cy="20" r="5"/><circle cx="8" cy="20" r="5"/><circle cx="24" cy="36" r="5"/></g>`)
const result = (message: string, art: string) => ({ message, art })
export const outcomes = {
  bus: [
    result('绿巴士到游乐园啦！', actionArt('绿巴士')),
    result('蓝巴士到游乐园啦！', actionArt('蓝巴士')),
  ],
  taxi: [
    result('到游乐园啦！', park),
    result('到医院啦！', actionArt('交给医生')),
    result('到超市啦！', actionArt('商店')),
  ],
  school: [result('小朋友进校园啦！', passenger('👧🏻'))],
  parcel: [
    result('两家都收到包裹啦！', actionArt('蓝包裹')),
    result('两家都收到包裹啦！', actionArt('红包裹')),
  ],
  sprinkle: [result('路洗干净，花开啦！', flowers)],
  garbage: [result('垃圾送到回收站啦！', bins)],
  fire: [
    result('小树的火灭啦！', actionArt('公园')),
    result('商店的火灭啦！', actionArt('商店')),
    result('高楼的火灭啦！', actionArt('高楼')),
    result('小猫安全下树啦！', passenger('🐱')),
  ],
  medic: animals.map((face, i) =>
    result('医生接到' + names[i] + '啦！', passenger(face)),
  ),
  lost: animals.map((face, i) =>
    result(names[i] + '和家人团聚啦！', passenger(face)),
  ),
  police: [
    result('路口畅通啦！', actionArt('指挥交通')),
    result('安全停好车啦！', parking),
  ],
  tow: [result('换好轮胎，能开啦！', actionArt('装轮胎'))],
} satisfies Record<Task, ReturnType<typeof result>[]>

// Save only completed trips. Never restore an in-progress scene or render stored markup.
export function finishTrip(task: Task, variant: number, label: HTMLElement) {
  const outcome = outcomes[task][variant]
  const district = cityTasks.some((id) => id === task) ? 'city' : 'rescue'
  storage.setItem(prefix + task, String(variant))
  storage.setItem(prefix + district, task)
  label.textContent = outcome.message
  label.insertAdjacentHTML('afterbegin', outcome.art)
  return outcome.message
}
export function tripResult(id: string) {
  const tasks =
    id === 'city' ? cityTasks : id === 'rescue' ? rescueTasks : undefined
  const key = tasks ? storage.getItem(prefix + id) : id
  const task = (tasks ?? [...cityTasks, ...rescueTasks]).find(
    (task) => task === key,
  )
  if (!task) return
  const value = storage.getItem(prefix + task)
  if (value === null || !/^[0-3]$/.test(value)) return
  return outcomes[task][Number(value)]
}
