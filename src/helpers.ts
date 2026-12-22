import { prop, scenery } from './streets'
import { passenger } from './passengers'
import type { Destination } from './town'
import { fleet } from './fleet'
import { setHeader } from './header'
import './helpers.css'

const missions: Partial<Record<Destination, { id: number; name: string }>> = {
  port: { id: 7, name: '港口吊装' },
}
export function setupHelpers(
  preview: (id: number, active?: boolean) => string,
  say: (text: string) => void,
  tone: (hz: number, duration?: number, delay?: number) => void,
  effect: (id: number, action: 'start' | 'work' | 'water') => void,
  home: () => void,
) {
  const ui = document.querySelector<HTMLElement>('#helpers')!
  function close() {
    ui.hidden = true
    ui.replaceChildren()
  }
  async function open(key: Destination) {
    const { id, name } = missions[key]!
    ui.hidden = false
    setHeader(name, '返回上一级', home)
    ui.innerHTML =
      '<div class="street"></div><div class="job-footer"><button class="job-tip"></button></div>'
    const street = ui.querySelector<HTMLElement>('.street')!
    street.insertAdjacentHTML('afterbegin', scenery(key))
    street.dataset.job = key
    const tip = ui.querySelector<HTMLButtonElement>('.job-tip')!
    function hint(text: string) {
      tip.textContent = text
      tip.onclick = () => say(text)
      say(text)
    }
    // Each round owns its nodes. Leaving detaches the street and stops the sequence.
    function move(target: HTMLElement, x: number, y: number) {
      target.style.left = x + '%'
      target.style.top = y + '%'
    }
    function piece(
      label: string,
      art: string,
      x: number,
      y: number,
      style = '',
    ) {
      const item = document.createElement('button')
      item.className = 'piece ' + style
      item.disabled = true
      item.setAttribute('aria-label', label)
      item.innerHTML = prop(art) ?? passenger(art)
      move(item, x, y)
      street.append(item)
      return item
    }
    function choose(text: string, items: HTMLButtonElement[]) {
      return new Promise<HTMLButtonElement>((resolve) => {
        if (!street.isConnected) return
        hint(text)
        for (const item of items) {
          item.disabled = false
          item.classList.add('ready')
          item.onclick = () => {
            for (const other of items) {
              other.classList.remove('ready')
              other.disabled = true
              other.onclick = null
            }
            tone(650)
            resolve(item)
          }
        }
      })
    }
    function wait(ms = 650) {
      return new Promise<void>((resolve) =>
        window.setTimeout(() => {
          if (street.isConnected) resolve()
        }, ms),
      )
    }
    piece(
      fleet[id].name,
      `<img alt="" src="${preview(id)}">`,
      24,
      68,
      'helper-car',
    )
    street.classList.add('port')
    const ship = piece('货船', '🚢', 80, 62, 'ship')
    const hook = piece('吊钩', '🪝', 42, 28, 'hook')
    for (const [i, color] of ['#ff864c', '#3bc3ba'].entries()) {
      const box = piece('集装箱', '', 50, 68, 'container-box')
      box.style.backgroundColor = color
      await choose('点集装箱，挂上吊钩', [box])
      move(hook, 50, 52)
      await wait()
      await choose('点吊钩，吊起来', [hook])
      move(hook, 50, 13)
      move(box, 50, 29)
      await wait()
      await choose('点货船，装船啦', [ship])
      move(hook, 73 + i * 13, 28)
      move(box, 73 + i * 13, 44)
      await wait()
      move(hook, 42, 28)
    }
    hook.remove()
    const success = '货船装满啦！'
    hint(success)
    ;[523, 659, 784, 1047].forEach((note, i) => tone(note, 0.2, i * 0.12))
    const footer = tip.parentElement!
    const replay = document.createElement('button')
    replay.textContent = '再玩一次'
    replay.onclick = () => open(key)
    const more = document.createElement('button')
    more.textContent = '换个任务'
    more.onclick = home
    footer.append(replay, more)
  }
  return { open, close }
}
