import { storage } from './progress'
import { celebrate } from './guidance'
import { enableDragging } from './drag'
import {
  colorKey,
  finishIndex,
  finishes,
  palette,
  paintIndex,
  saveFinish,
  type Finish,
} from './fleet'
import { icon } from './icons'
import './studio.css'

const colors = ['橙色', '黄色', '绿色', '蓝色', '紫色', '粉色', '红色', '白色']
const labels = {
  body: colors,
  roof: ['奶油色', ...colors],
  badge: finishes.badge,
  hub: ['金色', '红色', '绿色', '蓝色', '紫色', '黑色'],
}
type Tool = Finish | 'body'
const decals = ['★', '♥', 'ϟ', '×']
const pictures: Record<string, string> = {
  底盘: '<path fill="#607999" d="M5 25L30 15L44 21V28L18 39L5 33Z"/><path d="M5 25L18 31L44 21M18 31V39"/>',
  车轮: '<circle cx="24" cy="24" r="19" fill="#415375"/><circle cx="24" cy="24" r="12" fill="#fff6dc"/><circle cx="24" cy="24" r="6" fill="#ffaf26"/>',
  发动机:
    '<path fill="#819db3" d="M5 17H43V36H5Z"/><path fill="#eee" d="M9 10H16V23H9ZM21 10H28V23H21ZM33 10H40V23H33Z"/><circle cx="25" cy="32" r="6" fill="#ffae14"/>',
  车身: '<path fill="#ff714e" d="M4 33V23Q4 17 12 17L17 10H33L40 21Q45 21 45 33H39A6 6 0 0 0 27 33H20A6 6 0 0 0 8 33Z"/>',
  车门: '<path d="M9 40V8H29L39 22V40Z" fill="#ffbd29"/><path d="M14 22V13H26L33 22Z" fill="#a8edff"/><path d="M16 29H22"/>',
  车窗: '<path d="M5 36L11 12H37L43 36Z" fill="#5ad1ff"/><path d="M14 28L24 18M23 29L31 21" stroke="white"/>',
  车灯: '<ellipse cx="19" cy="24" rx="14" ry="16" fill="#ffde45"/><path d="M37 16L42 12M38 24H45M37 32L42 36"/>',
  车顶: '<path d="M5 29L12 14H35L43 29H5Z" fill="#82dafc"/><path d="M10 15Q10 8 17 8H31Q38 8 38 15Z" fill="#ff647e"/><path d="M6 33H42" stroke-width="6"/>',
  贴纸: '<path d="M24 4L30 17L44 19L34 29L36 43L24 36L11 43L14 29L4 19L18 17Z" fill="#ffce32"/>',
  喷枪: '<path fill="#fb6441" d="M6 17H34V28H24L20 41H10L15 27H6Z"/><path d="M12 5H30L27 17H16Z" fill="#ffdc66"/><path stroke="#28a6db" d="M38 18L44 14M39 23H46M38 28L44 32"/>',
}
function picture(label: string) {
  return `<svg aria-hidden="true" viewBox="0 0 48 48" stroke="#203f60" stroke-width="2.7" stroke-linejoin="round" stroke-linecap="round">${pictures[label]}</svg>`
}
const parts = ['底盘', '车轮', '发动机', '车身', '车门', '车窗', '车灯']
export function setupStudio(
  say: (text: string) => void,
  tone: (hz: number) => void,
  fit: (step: number) => void,
  update: (id: number, tool: Tool) => void,
  drive: () => void,
  paintCar: () => void,
) {
  const ui = document.querySelector<HTMLElement>('#studio')!
  const tray = ui.querySelector<HTMLElement>('.samples')!
  const tools = ui.querySelector<HTMLElement>('.studio-tools')!
  const gun = ui.querySelector<HTMLElement>('.sprayer')!
  const mount = document.createElement('div')
  mount.className = 'mount'
  mount.innerHTML = icon('logo')
  ui.prepend(mount)
  gun.innerHTML = picture('喷枪')
  function choice(
    parent: HTMLElement,
    label: string,
    art: string,
    run: () => void,
  ) {
    const item = document.createElement('button')
    item.setAttribute('aria-label', label)
    item.innerHTML = art
    item.onclick = run
    if (
      parent === tray ||
      (ui.classList.contains('building-car') && parts.includes(label))
    )
      enableDragging(item, mount, run)
    parent.append(item)
    return item
  }
  function open(id: number, assembly: boolean) {
    ui.hidden = false
    mount.classList.toggle('empty', assembly)
    ui.classList.toggle('building-car', assembly)
    tray.replaceChildren()
    tools.replaceChildren()
    delete tray.dataset.tool
    if (!assembly) return customize(id)
    let step = 0
    fit(0)
    const slots = parts.map((part) => {
      const slot = document.createElement('span')
      slot.innerHTML = picture(part)
      tray.append(slot)
      return slot
    })
    function next() {
      tools.replaceChildren()
      const part = parts[step]
      slots[step].className = 'wanted'
      say('把' + part + '装上去吧！')
      const options = [
        parts[(step + 2) % parts.length],
        parts[(step + 3) % parts.length],
      ]
      options.splice(step % 3, 0, part)
      let misses = 0
      for (const option of options) {
        choice(tools, option, picture(option) + option, () => {
          if (option !== part) {
            say('试试看，找一找' + part + '。')
            if (++misses < 2) return
            tools
              .querySelector('[aria-label="' + part + '"]')!
              .classList.add('suggest')
            return
          }
          celebrate(mount)
          mount.classList.remove('empty')
          slots[step].className = 'installed'
          fit(++step)
          tone(440 + step * 55)
          if (step < parts.length) return next()
          tools.replaceChildren()
          say('汽车装好了！给它喷上喜欢的颜色吧。')
          finishAssembly()
        })
      }
    }
    next()
  }
  function finishAssembly() {
    choice(
      tools,
      '去喷漆',
      picture('喷枪') + '去喷漆',
      paintCar,
    ).dataset.finished = ''
  }
  function customize(id: number) {
    tools.replaceChildren()
    const tabs = new Map<Tool, HTMLButtonElement>()
    function show(tool: Tool) {
      tray.dataset.tool = tool
      tray.replaceChildren()
      tabs.forEach((button, key) =>
        button.setAttribute('aria-pressed', String(key === tool)),
      )
      const values = tool === 'body' ? palette : finishes[tool]
      const selected = tool === 'body' ? paintIndex(id) : finishIndex(id, tool)
      values.forEach((value, index) => {
        const label = labels[tool][index]
        const item = choice(
          tray,
          label,
          tool === 'badge' ? decals[index] : '',
          () => {
            if (tool === 'body') storage.setItem(colorKey(id), value)
            else saveFinish(id, tool, index)
            for (const sibling of tray.children)
              sibling.setAttribute('aria-pressed', String(sibling === item))
            update(id, tool)
            tone(480 + index * 44)
            say(label)
            if (tool === 'body' || tool === 'roof') {
              gun.style.setProperty('--ink', value)
              gun.getAnimations().forEach((animation) => animation.cancel())
              gun.animate(
                [
                  { opacity: 0, translate: '-15% 55%' },
                  { opacity: 1, offset: 0.15 },
                  { opacity: 1, offset: 0.75 },
                  { opacity: 0, translate: '30% -60%' },
                ],
                { duration: 750 },
              )
            }
          },
        )
        item.className = tool
        if (tool !== 'badge') item.style.backgroundColor = value
        item.setAttribute('aria-pressed', String(index === selected))
      })
    }
    for (const [tool, label, art] of [
      ['body', '车身', '喷枪'],
      ['roof', '车顶', '车顶'],
      ['badge', '贴纸', '贴纸'],
      ['hub', '车轮', '车轮'],
    ] as const) {
      if (tool === 'hub' && (id === 10 || id === 13)) continue
      tabs.set(
        tool,
        choice(tools, label, picture(art) + label, () => {
          show(tool)
          say('给' + label + '换个样子吧！')
        }),
      )
    }
    choice(tools, '试车', icon('drive') + '试车', drive)
    show('body')
    say('点一下颜色，或者把它拖到车上吧！')
  }
  function close() {
    ui.hidden = true
    gun.getAnimations().forEach((animation) => animation.cancel())
  }
  return {
    open,
    close,
  }
}
