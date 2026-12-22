import { storage } from './progress'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { createCar } from './car'
import { fleet, paintIndex, palette } from './fleet'
import { icon } from './icons'
import './sandbox.css'

const key = 'toy-island-sandbox-v1'
const labels = ['挖土', '卸土', '推平', '浇筑', '铺路', '搭积木']
const tips = [
  '点一块地挖土，挖出来的土会装进自卸车。',
  '点一块地，把车里的土倒出来。',
  '点土堆，把它推平。',
  '选一块地，浇出结实的地基。',
  '点一块地，压出一段公路。',
  '点一块地放积木，再点一次就能搭高。',
]
const colors = ['#ff7259', '#ffc538', '#4cc6c0', '#8092ff']
function fresh() {
  return {
    soil: 0,
    plots: [2, 1, 0, 0, 1].map((height) => ({
      height,
      base: 'sand',
      blocks: 0,
    })),
  }
}
type Yard = ReturnType<typeof fresh>
function restore(): Yard {
  try {
    const saved = JSON.parse(storage.getItem(key) ?? 'null') as Yard
    if (
      saved &&
      Number.isInteger(saved.soil) &&
      saved.soil >= 0 &&
      saved.soil <= 6 &&
      saved.plots.length === 5 &&
      saved.plots.every(
        (p) =>
          ['sand', 'road', 'stone'].includes(p.base) &&
          Number.isInteger(p.height) &&
          Math.abs(p.height) <= 3 &&
          Number.isInteger(p.blocks) &&
          p.blocks >= 0 &&
          p.blocks <= 4,
      )
    )
      return saved
  } catch {
    /* A missing or damaged save starts with a fresh yard. */
  }
  return fresh()
}
export function sandbox(
  car: ReturnType<typeof createCar>,
  vehicles: number[],
  say: (s: string) => void,
  tone: (hz: number, duration?: number, delay?: number) => void,
  exit: () => void,
) {
  const ui = document.querySelector<HTMLElement>('#yard')!
  const crew = ui.querySelector<HTMLElement>('.yard-crew')!
  const plots = ui.querySelector<HTMLElement>('.plots')!
  const title = ui.querySelector<HTMLElement>('strong')!
  const voice = ui.querySelector<HTMLButtonElement>('.yard-voice')!
  const back = ui.querySelector<HTMLButtonElement>('.return-site')!
  const undo = ui.querySelector<HTMLButtonElement>('.undo-yard')!
  const reset = ui.querySelector<HTMLButtonElement>('.reset-yard')!
  const load = ui.querySelector<HTMLButtonElement>('.soil-load')!
  const scene = new THREE.Group()
  car.scene.add(scene)
  scene.visible = false
  function brick(
    parent: THREE.Group,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const mesh = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 0.1),
      new THREE.MeshStandardMaterial({ color }),
    )
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  let state = restore()
  const history: Yard[] = []
  let tool = 0
  let x = 0
  let move: { index: number; from: number; to: number; t: number } | undefined
  let last = ''
  const piles = state.plots.map((_, i) => {
    const group = new THREE.Group()
    scene.add(group)
    group.position.set((i - 2) * 3.15, 0, 3.9)
    const pad = brick(group, '#ffe397', 0, 0.06, 0, 3.13, 0.18, 3.4)
    const dash = brick(group, '#fff8ca', 0, 0.18, 0, 1.65, 0.05, 0.22)
    const soil = new THREE.Mesh(
      new THREE.SphereGeometry(1, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#df8b40' }),
    )
    soil.position.y = 0.15
    group.add(soil)
    const blocks = colors.map((_, j) => {
      const part = new THREE.Group()
      group.add(part)
      const color = colors[(i + j) % colors.length]
      brick(part, color, 0, 0.4, 0, 2.45, 0.8, 1.9)
      for (const side of [-1, 1])
        brick(part, color, side * 0.62, 0.84, 0, 0.55, 0.17, 0.65)
      return part
    })
    const button = document.createElement('button')
    button.onclick = () => work(i)
    plots.append(button)
    return { pad, dash, soil, blocks, button }
  })
  const cable = brick(scene, '#37485c', 0, 0, 0, 0.05, 1, 0.05)
  let facing = -1.38
  const cargo = new THREE.Group()
  scene.add(cargo)
  for (let i = 0; i < 6; i++)
    brick(
      cargo,
      '#e78a39',
      0.4 + (i % 3) * 0.44,
      2.12 + Math.floor(i / 3) * 0.29,
      0,
      0.47,
      0.42,
      0.83,
    )
  function update() {
    last = ''
    undo.disabled = !history.length
    load.textContent = '🚚 ' + state.soil + ' / 6'
    for (const [i, p] of state.plots.entries()) {
      const { pad, dash, soil, blocks, button } = piles[i]
      pad.material.color.set(
        p.height < 0
          ? '#995637'
          : p.base === 'road'
            ? '#63798a'
            : p.base === 'stone'
              ? '#d3e2ea'
              : '#ffdd8b',
      )
      dash.visible = p.base === 'road'
      soil.visible = p.height > 0
      soil.scale.set(1.36, Math.max(0.01, p.height * 0.58), 1.38)
      blocks.forEach((block, j) => {
        block.visible = j < p.blocks
        block.position.y = 0.17 + j * 0.82
      })
      button.setAttribute('aria-label', '地块' + (i + 1))
      button.textContent = move?.index === i ? '★' : '＋'
    }
  }
  function select(index: number) {
    if (move) return
    facing = -1.38
    tool = index
    const id = vehicles[tool]
    car.select(id)
    car.paint.color.set(palette[paintIndex(id)])
    title.textContent = fleet[id].name + ' · ' + labels[tool]
    Array.from(crew.children).forEach((cell, i) =>
      cell.classList.toggle('working', i === tool),
    )
    say(tips[tool])
    update()
  }
  function work(index: number) {
    if (move) return
    const plot = state.plots[index]
    let hint = ''
    if (tool === 0 && !plot.blocks && plot.base === 'sand') {
      if (state.soil === 6) hint = '车装满啦，点自卸车去卸土吧！'
      else if (plot.height < 0) hint = '已经挖到底啦，换个地方吧！'
    } else if (plot.blocks && tool !== 0 && tool !== 5)
      hint = '这里有积木，换个地方吧！'
    else if (tool === 1 && !state.soil)
      hint = '车里还没有土，先用挖掘机挖土吧！'
    else if (tool === 1 && plot.height >= 3) hint = '土堆够高啦，换个地方吧！'
    else if (tool === 5 && plot.blocks === 4)
      hint = '已经搭得很高啦，换个地方吧！'
    if (hint) {
      say(hint)
      return
    }
    const side = index > 2 ? -1 : 1
    const offset = [2.5, -1.5, 1.8, -1.8, 1.7, 3.3][tool]
    facing =
      tool === 5
        ? Math.atan2(-side * 3.3, 3.9) -
          Math.asin((0.36 * 0.91) / Math.hypot(3.3, 3.9))
        : -1.38 * side
    move = {
      index,
      from: x,
      to: THREE.MathUtils.clamp((index - 2) * 3.15 + offset * side, -5.7, 5.7),
      t: 0,
    }
    tone(210, 0.18)
    update()
  }
  function remember() {
    history.push(structuredClone(state))
    if (history.length > 40) history.shift()
  }
  function save() {
    storage.setItem(key, JSON.stringify(state))
    update()
  }
  function apply(index: number) {
    remember()
    const p = state.plots[index]
    if (tool === 0) {
      if (p.blocks) p.blocks--
      else if (p.base !== 'sand') p.base = 'sand'
      else {
        p.height--
        state.soil++
      }
    } else if (tool === 1) {
      p.height++
      state.soil--
      p.base = 'sand'
    } else {
      p.height = 0
      if (tool === 2) p.base = 'sand'
      if (tool === 3) p.base = 'stone'
      if (tool === 4) p.base = 'road'
      if (tool === 5) p.blocks++
    }
    tone(520, 0.18)
    tone(730, 0.2, 0.12)
    save()
  }
  undo.onclick = () => {
    if (move) return
    state = history.pop() ?? state
    save()
  }
  reset.onclick = () => {
    if (move) return
    remember()
    state = fresh()
    save()
  }
  load.onclick = () => select(1)
  voice.innerHTML = icon('sound')
  voice.onclick = () => say(tips[tool])
  back.innerHTML = icon('back')
  back.onclick = () => {
    move = undefined
    scene.visible = false
    ui.hidden = true
    exit()
  }
  function open(line: HTMLElement) {
    crew.replaceChildren()
    Array.from(line.children).forEach((item, i) => {
      const cell = item.cloneNode(true) as HTMLButtonElement
      cell.className = ''
      cell.onclick = () => select(i)
      crew.append(cell)
    })
    scene.visible = true
    ui.hidden = false
    select(tool)
  }
  function frame(dt: number, time: number) {
    let amount = 0
    if (move) {
      move.t = Math.min(1, move.t + dt / 1.32)
      x = THREE.MathUtils.lerp(
        move.from,
        move.to,
        THREE.MathUtils.smoothstep(move.t, 0, 0.52),
      )
      amount = Math.sin((Math.max(0, move.t - 0.45) / 0.55) * Math.PI)
      if (move.t === 1) {
        const index = move.index
        move = undefined
        apply(index)
      }
    }
    const pose = [innerWidth, innerHeight, move?.t].join('/')
    if (last === pose) return
    last = pose
    const unit = Math.min(innerWidth / 16.5, innerHeight / 10.5)
    plots.style.width = unit * 15.75 + 'px'
    cargo.visible = tool === 1
    cargo.position.set(x + amount * 0.5, amount * 0.42, 0)
    cargo.scale.x = facing > 0 ? -1 : 1
    cargo.children.forEach(
      (part, i) => (part.visible = i < state.soil && amount < 0.9),
    )
    cable.visible = false
    let reach: number | undefined
    if (tool === 5 && move && move.t >= 0.52) {
      const index = move.index
      const height = state.plots[index].blocks
      const piece = piles[index].blocks[height]
      const lift = 1 - THREE.MathUtils.smoothstep(move.t, 0.52, 1)
      amount = 0.36 + 0.24 * lift
      piece.visible = true
      piece.position.y = THREE.MathUtils.lerp(0.17 + height * 0.82, 3.04, lift)
      const tilt = 0.335 + amount * 0.295
      const offset = Math.sqrt((3.3 ** 2 + 3.9 ** 2) / 0.91 ** 2 - 0.36 ** 2)
      reach = (offset + 1.38) / Math.cos(tilt)
      const hook =
        0.08 +
        0.91 * (2.49 + Math.sin(tilt) * reach - 1.29 * (0.52 + amount * 0.36))
      const top = piece.position.y + 0.8
      cable.visible = true
      cable.position.set((index - 2) * 3.15, (hook + top) / 2, 3.9)
      cable.scale.y = Math.max(0.01, hook - top)
    }
    car.renderAtSite(x, 0, facing, amount, -x * 2, dt, time, unit, reach)
  }
  return { open, frame }
}
