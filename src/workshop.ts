import { celebrate } from './guidance'
import { setLevel, levelOf, hasTires, energyOf } from './condition'
import { icon } from './icons'
import './workshop.css'

function svg(content: string) {
  return `<svg viewBox="0 0 100 100" aria-hidden="true" stroke="#244363" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${content}</svg>`
}
function tire(color: string) {
  return svg(`<circle cx="50" cy="50" r="47" fill="#304562"/>
    <circle cx="50" cy="50" r="42" fill="none" stroke="#536785" stroke-dasharray="5 7" stroke-width="6"/>
    <circle cx="50" cy="50" r="33" fill="${color}" stroke="#fff"/>
    <circle cx="50" cy="50" r="10" fill="#e6f5fa"/>
    <path d="M21 49Q26 22 50 21" stroke="#fff" opacity=".55" fill="none"/>`)
}
export const wheelIcon = tire('#ffc24c')
export const wrench = svg(
  '<path fill="#cbeafa" d="M87 9Q51 0 53 34L9 72Q-1 96 24 94L67 49Q99 50 94 19L78 34L64 21Z"/><path stroke="#ff8749" stroke-width="12" d="M21 81L46 58"/>',
)
export const battery = svg(
  '<rect x="11" y="27" width="78" height="59" rx="9" fill="#47d9a5"/><path fill="#fff" d="M22 27V16H36V27M64 27V16H78V27"/><path fill="#ffec6c" d="M56 33L34 59H48L43 80L68 51H53Z"/>',
)
const glass = svg(
  '<path d="M8 76L22 23H78L92 76Z" fill="#8fe5fc"/><path d="M24 56L44 34M37 61L56 40" stroke="#fff" stroke-width="7"/>',
)
const pump = svg(
  '<path d="M46 12V41M25 12H67M26 89H66" stroke-width="9"/><rect x="33" y="34" width="26" height="52" rx="5" fill="#ff824f"/><path d="M58 75Q92 99 85 40H75" fill="none" stroke-width="6"/>',
)
const panel = svg(
  '<rect x="7" y="19" width="86" height="65" rx="14" fill="#ff7358"/><path d="M14 38H86" stroke="#ffc295" stroke-width="9"/><rect x="60" y="49" width="19" height="7" rx="3" fill="white"/>',
)
const faults = [
  {
    part: '车灯',
    tool: '灯泡',
    hint: '车灯不亮了，找个灯泡吧',
    art: icon('light'),
    fixed: icon('light'),
    damage: 'dim',
  },
  {
    part: '车窗',
    tool: '新玻璃',
    hint: '车窗裂了，换块玻璃吧',
    art: glass,
    fixed: glass,
    damage: 'crack',
  },
  {
    part: '电池',
    tool: '新电池',
    hint: '电池坏了，换个新电池吧',
    art: battery,
    fixed: battery,
    damage: 'dim',
  },
  {
    part: '轮胎',
    tool: '打气筒',
    hint: '轮胎瘪了，找打气筒吧',
    art: pump,
    fixed: wheelIcon,
    damage: 'flat',
  },
  {
    part: '车身',
    tool: '喷漆',
    hint: '车身刮花了，补点颜色吧',
    art: icon('paint'),
    fixed: panel,
    damage: 'scratch',
  },
  {
    part: '泥巴',
    tool: '海绵',
    hint: '车上有泥巴，找海绵擦一擦',
    art: icon('wash'),
    fixed: panel,
    damage: 'dirt',
  },
]
function shuffle<T>(items: T[]) {
  const list = items.slice()
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}

export function workshop(
  stage: HTMLElement,
  mode: 'repair' | 'tire' | 'pressure',
  car: HTMLImageElement,
  prompt: (
    title: string,
    speech: string,
    text?: string,
    click?: () => void,
  ) => void,
  tone: (hz: number) => void,
  engine: () => void,
  finish: () => void,
  id: number,
) {
  stage.innerHTML =
    '<div class="lift"><div class="deck"></div></div><div class="bench"></div>'
  const lift = stage.querySelector<HTMLElement>('.lift')!
  const deck = lift.querySelector<HTMLElement>('.deck')!
  const bench = stage.querySelector<HTMLElement>('.bench')!
  deck.append(car)
  let timer = 0
  function after(ms: number, next: () => void) {
    timer = window.setTimeout(next, ms)
  }
  function button(
    label: string,
    art: string,
    click: () => void,
    container = bench,
  ) {
    const item = document.createElement('button')
    item.setAttribute('aria-label', label)
    item.innerHTML = art
    item.onclick = click
    container.append(item)
    return item
  }
  function testDrive() {
    lift.classList.remove('raised')
    bench.innerHTML = '<div class="fixed-sign">✓</div>'
    prompt('检查完成！', '修好啦，开出去试一试！', '试车', () => {
      engine()
      prompt('出发啦！', '出发啦！')
      car.classList.add('leaving')
      after(950, finish)
    })
  }
  function repair() {
    const available = faults.filter((job) => {
      if (job.part === '轮胎') return hasTires(id)
      if (job.part === '电池') return energyOf(id) === 'charge'
      return true
    })
    const track = {
      part: '履带',
      tool: '扳手',
      art: wrench,
      damage: 'scratch',
      hint: '履带松啦，用扳手拧紧吧',
      fixed: svg(
        '<rect x="5" y="28" width="90" height="46" rx="23" fill="#263e56"/><g fill="#ffc24c"><circle cx="28" cy="51" r="14"/><circle cx="51" cy="51" r="10"/><circle cx="73" cy="51" r="14"/></g>',
      ),
    }
    if (!hasTires(id)) available.push(track)
    const special = available.find(
      (job) => job.part === '履带' || job.part === '电池',
    )
    const jobs = shuffle(available.filter((job) => job !== special)).slice(
      0,
      special ? 2 : 3,
    )
    if (special) jobs.unshift(special)
    function inspect(index: number) {
      const job = jobs[index]
      bench.innerHTML = `<div class="check-stars">${'★'.repeat(index)}${'☆'.repeat(3 - index)}</div>
      <div class="part ${job.damage}">${job.fixed}</div><div class="tools"></div>`
      const part = bench.querySelector<HTMLElement>('.part')!
      const tools = bench.querySelector<HTMLElement>('.tools')!
      const options = shuffle(available.filter((other) => other !== job)).slice(
        0,
        2,
      )
      prompt(job.hint, job.hint)
      let misses = 0
      for (const option of shuffle([...options, job])) {
        button(
          option.tool,
          option.art + '<span>' + option.tool + '</span>',
          () => {
            if (option !== job) {
              tone(320)
              if (++misses < 2) {
                prompt(job.hint, '这是' + option.tool + '。' + job.hint)
                return
              }
              tools
                .querySelectorAll('button')
                .forEach((item) =>
                  item.classList.toggle(
                    'active',
                    item.getAttribute('aria-label') === job.tool,
                  ),
                )
              prompt('试试发光的工具', '试试发光的' + job.tool + '吧！')
              return
            }
            if (job.part === '轮胎') setLevel(id, 'tire', 100)
            if (job.part === '泥巴') setLevel(id, 'wash', 100)
            if (job.part === '电池') setLevel(id, 'charge', 100)
            celebrate(part)
            tone(810)
            tools.replaceChildren()
            part.className = 'part repaired'
            bench.querySelector('.check-stars')!.textContent =
              '★'.repeat(index + 1) + '☆'.repeat(2 - index)
            prompt(
              '修好啦！',
              job.part === '泥巴' ? '擦干净啦！' : job.part + '修好啦！',
            )
            after(1100, () =>
              index === jobs.length - 1 ? testDrive() : inspect(index + 1),
            )
          },
          tools,
        )
      }
    }
    button('检查汽车', wrench, () => {
      lift.classList.add('raised')
      tone(550)
      inspect(0)
    }).className = 'inspect active'
    prompt('点扳手，检查汽车', '点一下扳手，帮汽车做检查吧！')
  }
  function changeTire() {
    const hub = document.createElement('div')
    hub.className = 'hub-wheel'
    hub.innerHTML = wheelIcon
    bench.append(hub)
    function bolts(install: boolean) {
      let count = 0
      const verb = install ? '拧紧' : '拆下'
      prompt(verb + '螺丝', '点一点发光的螺丝，' + verb + '三颗螺丝。')
      for (let i = 0; i < 3; i++) {
        const bolt = button(
          verb + '螺丝' + (i + 1),
          '',
          () => {
            bolt.disabled = true
            bolt.classList.remove('active')
            bolt.classList.toggle('empty', !install)
            tone(470 + count * 130)
            if (++count === 3) {
              if (install) inflate()
              else remove()
            }
          },
          hub,
        )
        bolt.className = 'lug active' + (install ? ' empty' : '')
      }
    }
    function remove() {
      const take = button(
        '取下旧轮胎',
        '',
        () => {
          tone(400)
          bench.replaceChildren()
          prompt('选一个新轮胎', '选一个喜欢的轮胎，装到车上吧！')
          for (const [name, color] of [
            ['红色', '#ff7968'],
            ['黄色', '#ffca49'],
            ['蓝色', '#4cc9ff'],
          ]) {
            button(name + '轮胎', tire(color), () => {
              tone(650)
              hub.innerHTML = tire(color)
              bench.replaceChildren(hub)
              bolts(true)
            }).className = 'spare'
          }
        },
        hub,
      )
      take.className = 'remove-tire active'
      prompt('取下旧轮胎', '点轮胎，把它取下来。')
    }
    function inflate() {
      const checking = mode === 'pressure'
      const initial = checking ? levelOf(id, 'tire') : 0
      const steps = Math.min(3, 100 - initial)
      let air = 0
      hub.classList.add('inflating')
      function showPressure(value: number) {
        hub.style.scale = '1 ' + (0.78 + (0.22 * value) / 100)
        if (checking) reading.textContent = value + '%'
      }
      const reading = document.createElement('output')
      if (checking) {
        reading.className = 'pressure-reading'
        hub.append(reading)
      }
      showPressure(initial)
      if (!steps) {
        prompt('轮胎的气足啦', '轮胎的气很足，不用打气啦！', '检查完成', testDrive)
        return
      }
      const handle = button('打气', pump, () => {
        tone(400 + air * 150)
        air++
        const value = initial + Math.floor(((100 - initial) * air) / steps)
        showPressure(value)
        if (checking || air === steps) setLevel(id, 'tire', value)
        dots.textContent = '●'.repeat(air) + '○'.repeat(steps - air)
        if (air === steps) {
          handle.disabled = true
          handle.classList.remove('active')
          if (checking)
            prompt('轮胎的气足啦', '气打足啦，轮胎圆滚滚！', '检查完成', testDrive)
          else
            prompt(
              '气打足啦！',
              '气打足啦，放下汽车吧！',
              '放下汽车',
              testDrive,
            )
        }
      })
      handle.className = 'air-pump active'
      const dots = document.createElement('span')
      dots.textContent = '○'.repeat(steps)
      handle.append(dots)
      prompt('点打气筒', '点一点打气筒，给轮胎打气！')
    }
    if (mode === 'pressure') return inflate()
    prompt('把车举起来', '点一下，把车抬起来吧！', '抬起汽车', () => {
      tone(510)
      lift.classList.add('raised')
      bolts(false)
    })
  }
  if (mode === 'repair') repair()
  else changeTire()
  return () => clearTimeout(timer)
}
