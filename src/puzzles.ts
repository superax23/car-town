import { illustrate } from './actionArt'
import { repairRoad } from './repairRoad'
import { enableDragging } from './drag'
import { setHeader } from './header'
import './puzzles.css'

const bones = [
  [
    '头骨',
    '0 0 86 76',
    '<path d="M74 23Q44 0 30 24L9 34Q1 59 28 58L48 55L69 68L78 52Z"/><circle cx="49" cy="31" r="8" fill="#774732"/><path d="M14 45H38M21 44V52M30 44V52"/>',
  ],
  [
    '身体',
    '70 44 130 83',
    '<path d="M76 56Q96 77 129 65T194 74" stroke-width="12"/><path d="M100 73Q82 117 118 114M125 69Q112 117 136 113M151 64Q163 88 149 107M174 69Q188 94 164 109" fill="none" stroke-width="9"/>',
  ],
  [
    '尾巴',
    '185 42 116 72',
    '<path d="M190 66Q254 88 291 49Q284 102 193 83Z"/>',
  ],
  [
    '腿骨',
    '62 98 145 70',
    '<path d="M100 110L113 113L99 145L108 158H76L88 143ZM164 104L175 109L189 134L177 148L187 159H153L175 134Z"/>',
  ],
]
function bone(i: number, small = false) {
  return `<svg aria-hidden="true" viewBox="${small ? bones[i][1] : '0 0 300 170'}" fill="currentColor" stroke="#844729" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${bones[i][2]}</svg>`
}
export function puzzle(
  fossil: boolean,
  say: (text: string) => void,
  tone: (hz: number) => void,
  back: () => void,
) {
  const site = document.querySelector<HTMLElement>('#site')!
  site.inert = true
  const panel = document.createElement('section')
  panel.className = fossil ? 'puzzle' : 'puzzle road-repair'
  let route = 0
  let stopCar: (() => void) | undefined
  document.querySelector('main')!.append(panel)
  setHeader(fossil ? '恐龙化石' : '道路修补', '返回上一级', () => {
    stopCar?.()
    window.speechSynthesis?.cancel()
    panel.remove()
    site.inert = false
    back()
  })
  function round() {
    stopCar?.()
    panel.innerHTML =
      '<div class="puzzle-board"></div><div class="puzzle-tools"></div>'
    const board = panel.firstElementChild as HTMLElement
    const tools = panel.lastElementChild!
    function finish() {
      tone(930)
      say(fossil ? '恐龙拼好啦！' : '小路接通啦，小车到家了！')
      const replay = document.createElement('button')
      illustrate(replay, '再玩一次')
      replay.onclick = round
      tools.replaceChildren(replay)
    }
    if (!fossil) {
      stopCar = repairRoad(board, tools, route++, say, tone, finish)
      return
    }
    board.innerHTML = bones.map((_, i) => bone(i)).join('')
    let step = 0
    let misses = 0
    function request() {
      misses = 0
      board.children[step].classList.add('wanted')
      say('找到' + bones[step][0] + '，拼上去吧！')
    }
    for (const i of [2, 0, 3, 1]) {
      const item = document.createElement('button')
      item.setAttribute('aria-label', bones[i][0])
      item.innerHTML = bone(i, true)
      const add = () => {
        if (step !== i) {
          say('找一找' + bones[step][0])
          if (++misses < 2) return
          tools.children[[2, 0, 3, 1].indexOf(step)].classList.add('active')
          return
        }
        item.disabled = true
        board.children[i].setAttribute('class', 'placed')
        tone(490 + i * 100)
        if (++step === bones.length) finish()
        else request()
      }
      item.onclick = add
      enableDragging(item, board, add)
      tools.append(item)
    }
    request()
  }
  round()
}
