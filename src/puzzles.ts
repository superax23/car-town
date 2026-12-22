import { illustrate } from './actionArt'
import { guide } from './guidance'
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
  panel.className = 'puzzle'
  document.querySelector('main')!.append(panel)
  setHeader(fossil ? '恐龙化石' : '道路修补', '返回上一级', () => {
    panel.remove()
    site.inert = false
    back()
  })
  function round() {
    panel.innerHTML =
      '<div class="puzzle-board"></div><div class="puzzle-tools"></div>'
    const board = panel.firstElementChild as HTMLElement
    const tools = panel.lastElementChild!
    function finish() {
      tone(930)
      say(fossil ? '恐龙拼好啦！' : '道路修好啦！')
      const replay = document.createElement('button')
      illustrate(replay, '再玩一次')
      replay.onclick = round
      tools.replaceChildren(replay)
    }
    if (fossil) {
      board.innerHTML = bones.map((_, i) => bone(i)).join('')
      let step = 0
      function request() {
        board.children[step].classList.add('wanted')
        guide(tools.children[[2, 0, 3, 1].indexOf(step)] as HTMLElement, {
          to: board.children[step] as HTMLElement,
        })
        say('找到' + bones[step][0] + '，拼上去吧！')
      }
      for (const i of [2, 0, 3, 1]) {
        const item = document.createElement('button')
        item.setAttribute('aria-label', bones[i][0])
        item.innerHTML = bone(i, true)
        const add = () => {
          if (step !== i) {
            say('找一找' + bones[step][0])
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
    } else {
      board.classList.add('potholes')
      say('把石子拖到路坑里吧！')
      function offerGravel() {
        const next = board.querySelector<HTMLButtonElement>('button:enabled')!
        const gravel = document.createElement('button')
        gravel.setAttribute('aria-label', '填石子')
        gravel.innerHTML =
          '<svg viewBox="0 0 100 64" stroke="#69482f" stroke-width="3"><path fill="#c69c79" d="M8 53L17 29L38 21L57 53Z"/><path fill="#ffe1a4" d="M31 29L40 9L62 6L77 32L53 46Z"/><path fill="#ac9076" d="M43 54L59 28L78 25L93 54Z"/></svg>'
        gravel.onclick = () => next.click()
        enableDragging(gravel, board, (event) => {
          const holes = Array.from(
            board.querySelectorAll<HTMLButtonElement>('button:enabled'),
          )
          const distance = (hole: HTMLElement) => {
            const rect = hole.getBoundingClientRect()
            return Math.abs(rect.left + rect.width / 2 - event.clientX)
          }
          holes.sort((a, b) => distance(a) - distance(b))[0]?.click()
        })
        guide(gravel, { to: next })
        tools.replaceChildren(gravel)
      }
      let filled = 0
      for (let i = 0; i < 3; i++) {
        const hole = document.createElement('button')
        hole.setAttribute('aria-label', '路坑' + (i + 1))
        hole.onclick = () => {
          hole.disabled = true
          tone(430 + filled * 65)
          if (++filled < 3) offerGravel()
          else {
            say('点压路机，把路压平！')
            const roller = document.createElement('button')
            roller.className = 'roller'
            roller.setAttribute('aria-label', '压路机')
            roller.innerHTML =
              '<svg viewBox="0 0 100 65"><path d="M20 45V8H58V27H89V46Z" fill="#ffb225" stroke="#875936" stroke-width="4"/><path d="M29 15H51V33H29Z" fill="#97efff"/><circle cx="22" cy="48" r="15" fill="#334863"/><rect x="55" y="37" width="42" height="24" rx="8" fill="#abc2d4" stroke="#334863" stroke-width="3"/></svg>'
            roller.onclick = async () => {
              roller.disabled = true
              const road = board.getBoundingClientRect()
              const car = roller.getBoundingClientRect()
              const y = road.top + (road.height - car.height) / 2 - car.top
              const start = road.left - car.left
              const end = road.right - car.right
              await roller.animate(
                [
                  { translate: `${start}px ${y}px` },
                  { translate: `${end}px ${y}px` },
                ],
                { duration: 1100 },
              ).finished
              if (!panel.isConnected) return
              board.replaceChildren()
              finish()
            }
            enableDragging(roller, board, () => roller.click())
            guide(roller, { to: board })
            tools.replaceChildren(roller)
          }
        }
        board.append(hole)
      }
      offerGravel()
    }
  }
  round()
}
