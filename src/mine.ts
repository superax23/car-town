import { guide } from './guidance'
import { illustrate } from './actionArt'
import * as THREE from 'three'
import type { createCar } from './car'
import { palette, paintIndex } from './fleet'
import { rock, treasures } from './treasure'
import './mine.css'

const kinds = ['宝石', '化石', '宝箱']
const gifts = ['💎', '🦖', '🧸', '🥚']
function newRound() {
  const order = treasures.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return {
    order,
    found: [] as number[],
    pending: -1,
    delivered: false,
    placed: 0,
    gifts: [] as string[],
  }
}
export function mineGame(
  car: ReturnType<typeof createCar>,
  say: (text: string) => void,
  tone: (hz: number, duration?: number, delay?: number) => void,
) {
  const ui = document.querySelector<HTMLElement>('#mine')!
  const shelf = ui.querySelector<HTMLElement>('.mine-shelf')!
  const choices = ui.querySelector<HTMLElement>('.choices')!
  const prize = ui.querySelector<HTMLButtonElement>('.find')!
  const title = ui.querySelector<HTMLElement>('strong')!
  const start = ui.querySelector<HTMLButtonElement>('.haul')!
  const cargo = new THREE.Group()
  car.scene.add(cargo)
  cargo.visible = false
  for (const [i, color] of [
    '#ff4579',
    '#52dfff',
    '#fff1bb',
    '#ffbb65',
    '#48cf86',
    '#ae61ec',
  ].entries()) {
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.46),
      new THREE.MeshStandardMaterial({ color }),
    )
    gem.position.set(
      ((i % 3) - 1) * 0.55,
      2.22 + (i % 2) * 0.16,
      -0.55 - Math.floor(i / 3) * 0.65,
    )
    cargo.add(gem)
  }
  const truckScale = 0.8
  const truckBed = document.createElement('div')
  truckBed.className = 'truck-bed'
  truckBed.setAttribute('aria-hidden', 'true')
  ui.append(truckBed)
  const unitSize = () => Math.min(innerWidth / 15.7, innerHeight / 9.5)
  function bedCenter(): [number, number] {
    const unit = unitSize()
    return [innerWidth / 2 - 3.4 * unit, innerHeight * 0.655 - 1.65 * unit]
  }
  let loadOrigin = [0, 0]
  let truck: THREE.Group | undefined
  const change = ui.querySelector<HTMLButtonElement>('.mine-switch')!
  let state = newRound()
  function openDigging() {
    state = newRound()
    refresh()
  }
  change.onclick = () => {
    if (!motion) openDigging()
  }
  const current = () =>
    state.delivered ? state.found[state.placed] : state.pending
  let motion: 'drive' | 'load' | undefined
  let progress = 0
  let message = ''
  let lastPose = ''

  let drag: PointerEvent | undefined
  const ready = () => state.found.length === treasures.length
  function speak() {
    say(message)
  }
  function button(name: string, image: string, run: () => void) {
    const item = document.createElement('button')
    item.setAttribute('aria-label', name)
    item.innerHTML = image
    item.onclick = run
    return item
  }
  let misses = 0
  function sort(kind: number) {
    const item = treasures[current()]
    if (!item) return
    if (kind !== item.kind) {
      misses++
      if (misses === 1) say('这是' + item.name + '，看看哪个篮子有一样的图案？')
      else {
        say('试试放进' + kinds[item.kind] + '篮子吧')
        choices.children[item.kind].classList.add('suggest')
      }
      return
    }
    state.placed++
    tone(620, 0.16)
    tone(860, 0.24, 0.12)
    refresh()
  }
  function cancelDrag() {
    drag = undefined
    prize.style.translate = ''
  }
  prize.onpointerdown = (e) => {
    if (!e.isPrimary || motion || drag) return
    drag = e
    prize.setPointerCapture(e.pointerId)
  }
  prize.onpointermove = (e) => {
    if (drag?.pointerId !== e.pointerId) return
    prize.style.translate =
      e.clientX - drag.clientX + 'px ' + (e.clientY - drag.clientY) + 'px'
  }
  prize.onpointercancel = () => {
    cancelDrag()
  }
  prize.onpointerup = (e) => {
    if (drag?.pointerId !== e.pointerId) return
    const moved = Math.hypot(e.clientX - drag.clientX, e.clientY - drag.clientY)
    cancelDrag()
    if (moved < 8) return load()
    if (!state.delivered) {
      const [x, y] = bedCenter()
      const radius = Math.max(46, unitSize() * 1.7)
      if (Math.hypot(e.clientX - x, e.clientY - y) < radius)
        load([e.clientX - innerWidth / 2, e.clientY - prize.offsetTop])
      else speak()
      return
    }
    const bins = Array.from(choices.children)
    const index = bins.findIndex((bin) => {
      const r = bin.getBoundingClientRect()
      return (
        e.clientX >= r.left - 6 &&
        e.clientX <= r.right + 6 &&
        e.clientY >= r.top - 20 &&
        e.clientY <= r.bottom + 16
      )
    })
    if (index >= 0) sort(index)
  }
  // Pointer release handles taps and drags. Keep keyboard activation separate.
  prize.onclick = (event) => {
    if (!event.detail) load()
  }
  function load(origin = [0, 0]) {
    if (motion) return
    if (state.delivered) {
      speak()
      return
    }
    if (state.pending < 0) return
    if (treasures[state.pending].kind === 2) {
      const gift = gifts[Math.floor(Math.random() * gifts.length)]
      state.gifts[state.pending] = gift
      prize.textContent = gift
      tone(940, 0.25)
    }
    start.disabled = true
    delete prize.dataset.demo
    loadOrigin = origin
    truckBed.hidden = true
    motion = 'load'
    progress = 0
  }
  start.onclick = () => {
    if (motion) return
    if (state.pending >= 0) {
      prize.click()
      return
    }
    if (state.delivered) {
      openDigging()
    } else {
      motion = 'drive'
      progress = 0
      start.disabled = true
      tone(190, 0.25)
      tone(280, 0.22, 0.15)
    }
  }
  function refresh() {
    misses = 0
    delete prize.dataset.demo
    delete start.dataset.demo
    motion = undefined
    lastPose = ''
    cancelDrag()
    if (!truck) {
      truck = car.parkedTruck()
      truck.scale.multiplyScalar(truckScale)
      car.scene.add(truck)
    }
    truck.visible = !ready()
    cargo.scale.setScalar(ready() ? 1 : truckScale)
    truckBed.hidden = state.delivered || state.pending < 0
    const vehicle = ready() ? 11 : 13
    car.select(vehicle)
    car.paint.color.set(palette[paintIndex(vehicle)])
    shelf.replaceChildren()
    choices.replaceChildren()
    change.hidden = !ready() || state.placed === treasures.length
    change.textContent = '重新寻宝'
    const found = treasures[current()]
    const sorting = state.delivered && !!found
    ui.closest('main')!.classList.toggle('delivered', state.delivered)
    ui.dataset.phase = sorting
      ? 'sort'
      : state.delivered
        ? 'gallery'
        : ready()
          ? 'haul'
          : found
            ? 'open'
            : 'dig'
    prize.style.translate = ''
    prize.style.scale = ''
    prize.style.opacity = ''
    for (const [i, item] of treasures.entries()) {
      const collected = (
        state.delivered ? state.found.slice(0, state.placed) : state.found
      ).includes(i)
      const cell = button(
        collected ? item.name : '等待发现',
        collected ? item.image : '☆',
        () => {
          if (state.gifts[i])
            cell.innerHTML = cell.querySelector('svg')
              ? state.gifts[i]
              : item.image
          say(item.name)
          tone(400 + i * 75, 0.2)
          cell.animate([{ scale: '1' }, { scale: '1.24' }, { scale: '1' }], {
            duration: 420,
          })
        },
      )
      cell.disabled = !collected
      shelf.append(cell)
    }
    start.hidden = !ready() || sorting
    start.disabled = false
    prize.hidden = !found
    if (ready() && !sorting) {
      title.textContent = state.delivered ? '宝物收藏馆' : '装车完成'
      illustrate(start, state.delivered ? '再挖一次' : '送到收藏馆')
      message = state.delivered
        ? '宝物到家啦！点一点，听听它们的名字。'
        : '装满啦，开动小货车，把宝物送回收藏馆！'
    } else if (found) {
      prize.innerHTML = found.image
      prize.setAttribute('aria-label', found.name)
      if (sorting) {
        title.textContent = '收藏馆 · ' + found.name
        message = '把' + found.name + '放到一样的图案上吧！'
        for (const [i, kind] of kinds.entries()) {
          const images = treasures
            .filter((t) => t.kind === i)
            .map((t) => t.image)
            .join('')
          const bin = button(
            kind,
            '<div>' + images + '</div><span>' + kind + '</span>',
            () => sort(i),
          )
          choices.append(bin)
        }
      } else {
        title.textContent = found.name
        start.hidden = false
        illustrate(start, '装车')
        message = '发现了' + found.name + '！拖到左边的小货车上吧！'
      }
    } else {
      title.textContent = ''
      message = state.found.length
        ? '装好啦！再选一块石头吧。'
        : '点一块石头，看看藏着什么宝物！'
      for (const [i, id] of state.order.entries()) {
        const stone = button('石头' + (i + 1), rock, () => {
          if (motion) return
          state.pending = id
          tone(580, 0.16)
          tone(790, 0.2, 0.1)
          refresh()
        })
        let origin: number | undefined
        stone.onpointerdown = (e) => {
          if (motion || !e.isPrimary) return

          origin = e.clientY
          stone.setPointerCapture(e.pointerId)
        }
        stone.onpointermove = (e) => {
          if (origin !== undefined && !motion)
            progress = Math.min(0.93, Math.max(0, (origin - e.clientY) / 120))
        }
        stone.onpointerup = () => {
          if (origin === undefined) return
          origin = undefined
          stone.click()
        }
        stone.onpointercancel = () => {
          origin = undefined
          progress = 0
        }
        stone.disabled = state.found.includes(id)
        stone.style.animationDelay = i * 0.16 + 's'
        choices.append(stone)
      }
    }
    progress = 0
    if (found)
      guide(
        prize,
        sorting
          ? { gesture: '↓', voice: '拖到一样的图案上吧' }
          : { to: bedCenter, voice: '拖到小货车上吧' },
      )
    else if (ready() && !state.delivered) guide(start)
    speak()
  }
  function frame(dt: number, time: number) {
    if (motion) {
      progress = Math.min(1, progress + dt / (motion === 'drive' ? 2.3 : 1.65))
      if (progress === 1) {
        if (motion === 'load') {
          state.found.push(state.pending)
          state.pending = -1
        } else state.delivered = true
        tone(580, 0.18)
        tone(790, 0.23, 0.13)
        refresh()
      }
    }
    const pose = [innerWidth, innerHeight, motion, progress].join('/')
    if (lastPose === pose) return
    lastPose = pose
    const unit = unitSize()
    const [bedX, bedY] = bedCenter()
    if (!truckBed.hidden) {
      truckBed.style.left = bedX + 'px'
      truckBed.style.top = bedY + 'px'
      truckBed.style.width = Math.max(44, 2.2 * unit) + 'px'
    }
    const driving = motion === 'drive'
    const loading = motion === 'load'
    const drop = loading ? Math.max(0, (progress - 0.36) / 0.64) : 0
    const lift = ready()
      ? 0
      : loading
        ? 1 - drop
        : state.pending >= 0
          ? 1
          : progress
    const x = ready()
      ? driving
        ? -3 + 3 * Math.cos(progress * 2 * Math.PI)
        : state.delivered && current() !== undefined
          ? 4
          : 0
      : 3.05 - 2.65 * Math.sin(drop * Math.PI)
    const turn = driving ? progress : state.delivered ? 1 : 0
    const yaw = -Math.PI / 2 - Math.PI * turn
    if (loading) {
      const xOffset =
        loadOrigin[0] * (1 - drop) + (bedX - innerWidth / 2) * drop
      const yOffset =
        loadOrigin[1] * (1 - drop) + (bedY - prize.offsetTop) * drop
      const arc = loadOrigin[0] ? 0 : unit * Math.sin(Math.PI * drop)
      prize.style.translate = `${xOffset}px ${yOffset - arc}px`
      prize.style.scale = String(1 - 0.76 * drop)
      prize.style.opacity = String(Math.min(1, (1 - drop) * 4))
    }
    cargo.visible = !state.delivered
    cargo.children.forEach(
      (mesh, i) => (mesh.visible = state.found.includes(i)),
    )
    cargo.position.set(ready() ? x : -4.1, 0, 0)
    cargo.rotation.y = yaw
    car.renderAtSite(
      x,
      0,
      yaw,
      lift,
      -x * 2,
      dt,
      time,
      ready() ? unit * truckScale : unit,
    )
  }
  return {
    openDigging,
    frame,
    speak,
    close() {
      if (truck) truck.visible = false
      cargo.visible = false
      cancelDrag()
    },
  }
}
