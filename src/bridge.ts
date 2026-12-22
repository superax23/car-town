import { describe, type Speak } from './english'
import { saveBridge, seeVehicle } from './progress'
import { placement } from './placement'
import { guide, completeAction, retryAction } from './guidance'
import { illustrate } from './actionArt'
import { setHeader } from './header'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { createCar } from './car'
import { palette, paintIndex } from './fleet'
import './bridge.css'

const steps = [
  '左边桥柱',
  '右边桥柱',
  '左桥面',
  '中间桥面',
  '右桥面',
  '小船过桥',
  '开车过桥',
  '再建一次',
]

export function setupBridge(
  car: ReturnType<typeof createCar>,
  say: Speak,
  tone: (n: number, d?: number, delay?: number) => void,
  leave: () => void,
) {
  const ui = document.querySelector<HTMLElement>('#bridge')!
  const action = ui.querySelector<HTMLButtonElement>('.place')!
  const area = ui.querySelector<HTMLButtonElement>('.river')!
  const stars = ui.querySelector<HTMLElement>('.bridge-stars')!
  const title = ui.querySelector<HTMLElement>('strong')!
  const scene = new THREE.Group()
  scene.visible = false
  car.scene.add(scene)
  function block(
    parent: THREE.Group,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const obj = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 0.07),
      new THREE.MeshStandardMaterial({ color }),
    )
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  const white = '#fff8df'
  const road = '#546885'
  block(scene, '#36c7ee', 0, -2.62, 1, 60, 0.25, 26)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (6.1 + 1.58 * i)
      const z = -6 - (i % 2) * 2.5
      block(scene, '#aa6131', x, 0.5, z, 0.35, 1.4, 0.35)
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.92, 14, 10),
        new THREE.MeshStandardMaterial({
          color: i % 2 ? '#2ca779' : '#5eca48',
        }),
      )
      crown.scale.y = 1.4
      crown.position.set(x, 1.85 + (i % 2) * 0.32, z)
      scene.add(crown)
    }
    for (let i = 0; i < 9; i++) {
      const x = side * (5.55 + i * 0.58)
      const z = 4 + Math.sin(i * 12.8) * 3
      block(scene, '#269843', x, 0.05, z, 0.1, 0.5, 0.1)
      block(
        scene,
        [white, '#ff638e', '#ffb91c'][i % 3],
        x,
        0.34,
        z,
        0.34,
        0.34,
        0.31,
      )
    }
    block(scene, '#d49452', side * 15, -1.48, 0, 20, 2.48, 22)
    block(scene, '#88d948', side * 15, -0.26, 0, 20, 0.25, 22)
    block(scene, road, side * 15, -0.1, 0, 20, 0.32, 3.4)
    for (let i = 0; i < 6; i++)
      block(scene, white, side * (5.9 + i * 1.5), 0.07, 0, 0.83, 0.04, 0.12)
  }
  const waves = Array.from({ length: 26 }, (_, i) =>
    block(
      scene,
      '#a1f6fc',
      Math.sin(i * 32) * 4,
      -2.49,
      ((i * 7) % 26) * 0.84 - 11,
      0.56,
      0.04,
      0.11,
    ),
  )
  const anchors = [-5 / 3, 5 / 3, -10 / 3, 0, 10 / 3]
  const landing = placement(ui)
  const swing = 2.4
  const parts = anchors.map((x, i) => {
    const piece = new THREE.Group()
    scene.add(piece)
    piece.position.x = x
    if (i < 2) {
      block(piece, '#ffb22d', 0, -1.56, 0, 0.96, 2.25, 2.75)
      block(piece, white, 0, -0.55, 0, 1.44, 0.32, 3.35)
      block(piece, '#e77135', 0, -2.3, 0, 1.4, 0.42, 3.2)
    } else {
      block(piece, road, 0, -0.16, 0, 3.34, 0.44, 3.4)
      for (const side of [-1, 1]) {
        block(piece, white, side * 0.83, 0.08, 0, 0.9, 0.04, 0.12)
        block(
          piece,
          ['#ff6849', '#ffbc25', '#36bfa5'][i - 2],
          0,
          -0.23,
          side * 1.7,
          3.34,
          0.45,
          0.18,
        )
        for (const offset of [-1.4, 0, 1.4])
          block(piece, white, offset, 0.25, side * 1.65, 0.11, 0.63, 0.11)
        block(piece, '#ff8e23', 0, 0.57, side * 1.65, 3.32, 0.14, 0.14)
      }
    }
    return piece
  })
  const bridges = ['升降桥', '木桥', '石桥']
  const styleButton = document.createElement('button')
  styleButton.className = 'bridge-style'
  ui.append(styleButton)
  let style = 0
  const finishes = parts.slice(2).map((part) => {
    const timber = new THREE.Group()
    const stone = new THREE.Group()
    part.add(timber, stone)
    for (let i = 0; i < 7; i++)
      block(
        timber,
        i % 2 ? '#d69656' : '#eeb873',
        (i - 3) * 0.47,
        0.095,
        0,
        0.45,
        0.08,
        3.22,
      )
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++)
        block(
          stone,
          i % 2 ? '#a8b6c2' : '#8193aa',
          (i - 2) * 0.66,
          -0.09,
          side * 1.71,
          0.64,
          0.73,
          0.27,
        )
      block(stone, '#e1e6f1', 0, 0.52, side * 1.7, 3.3, 0.3, 0.31)
    }
    return { timber, stone }
  })
  function switchStyle(value: number) {
    style = value
    styleButton.textContent = bridges[style] + ' ↻'
    for (const item of finishes) {
      item.timber.visible = style === 1
      item.stone.visible = style === 2
    }
  }
  switchStyle(0)
  styleButton.onclick = () => {
    if (running || pointer) return
    switchStyle((style + 1) % 3)
    if (step === 7) saveBridge(style)
    if (step === 5) refresh()
    else say(bridges[style])
  }
  const cable = block(scene, '#36435c', 0, 0, 0, 0.055, 1, 0.055)
  const boat = new THREE.Group()
  scene.add(boat)
  block(boat, '#fb4238', 0, 0, 0, 1.2, 0.5, 2)
  block(boat, white, 0, 0.33, 0, 1.26, 0.2, 2.05)
  block(boat, '#44a9ec', 0, 0.64, -0.1, 0.93, 0.55, 0.96)
  block(boat, '#ffda45', 0, 0.96, -0.1, 1.14, 0.17, 1.2)
  block(boat, '#ff6343', 0, 1.14, -0.4, 0.3, 0.35, 0.29)
  let driver = 0,
    step = 0,
    progress = 0
  let running = false
  let pointer: PointerEvent | undefined
  let message = ''
  const lifting = () => step === 5 && style === 0
  function refresh() {
    progress = 0
    running = false
    pointer = undefined
    action.disabled = false
    const vehicle = step < 5 ? 7 : driver
    seeVehicle(vehicle)
    car.select(vehicle)
    car.paint.color.set(palette[paintIndex(vehicle)])
    illustrate(action, lifting() ? '升起桥面' : steps[step])
    title.textContent = step === 7 ? '大桥通车啦！' : ''
    stars.textContent = '★'.repeat(step) + '☆'.repeat(7 - step)
    area.disabled = step === 7
    if (step < 5) {
      const pillar = step < 2
      landing.show(
        action,
        anchors[step],
        pillar ? -1.45 : 0,
        pillar ? 1.55 : 3.35,
        pillar ? 2.35 : 1.35,
        swing,
        3.1,
        20.8,
        14.5,
        step < 2 ? 'bridge:pillar' : 'bridge:deck',
      )
    } else if (step === 7) delete action.dataset.demo
    else
      guide(action, {
        skill: lifting() ? 'bridge:lift' : 'bridge:' + step,
        from: () => {
          const scale = Math.min(innerWidth / 20.8, innerHeight / 14.5)
          const offset = step === 5 ? 0 : 7
          return [innerWidth / 2 + offset * scale, innerHeight * 0.655 - scale]
        },
        gesture: lifting() ? '↑' : step === 6 ? '←' : '↓',
      })
    message =
      step < 5
        ? '拖到绿框里，放好' + steps[step] + '。'
        : step === 5
          ? lifting()
            ? '向上抬起桥面，让小船通过吧！'
            : '让小船从桥下穿过去吧！'
          : step === 6
            ? '开着你的车，试试新桥吧！'
            : '大桥通车啦！'
    say(message)
  }
  function advance() {
    if (running || pointer) return
    if (step === 7) {
      step = 0
      refresh()
      return
    }
    if (step === 5) describe(say, lifting() ? 'Up' : 'Boat')
    if (step === 6) describe(say, 'Bridge')
    completeAction(action)
    landing.hide(true)
    running = true
    action.disabled = true
    tone(260, 0.2)
  }
  action.onclick = advance
  area.onpointerdown = (e) => {
    if (running || !e.isPrimary || pointer) return
    pointer = e
    area.setPointerCapture(e.pointerId)
  }
  area.onpointermove = (e) => {
    if (pointer?.pointerId !== e.pointerId) return
    if (step < 5) {
      const scale = Math.min(innerWidth / 20.8, innerHeight / 14.5)
      const left = pointer.clientX - e.clientX
      const down = e.clientY - pointer.clientY
      // Project onto the crane path so small sideways slips are harmless.
      progress = Math.max(
        0,
        Math.min(
          0.98,
          (left * swing + down * 3.1) / (scale * (swing ** 2 + 3.1 ** 2)),
        ),
      )
      return
    }
    if (lifting()) {
      const rise = 2.3 * Math.min(innerWidth / 20.8, innerHeight / 14.5)
      progress = Math.max(
        0,
        Math.min(0.3, (0.3 * (pointer.clientY - e.clientY)) / rise),
      )
      return
    }
    const delta =
      step === 6 ? pointer.clientX - e.clientX : e.clientY - pointer.clientY
    progress = Math.min(
      0.98,
      Math.max(0, delta / (step === 6 ? innerWidth * 0.6 : innerHeight * 0.24)),
    )
  }
  area.onpointerup = (e) => {
    if (pointer?.pointerId === e.pointerId) {
      const tap =
        Math.hypot(e.clientX - pointer.clientX, e.clientY - pointer.clientY) < 9
      pointer = undefined
      if (tap || progress >= (lifting() ? 0.13 : 0.45)) advance()
      else {
        progress = 0
        retryAction(action)
        say(message)
      }
    }
  }
  area.onpointercancel = () => {
    pointer = undefined
    progress = 0
  }
  function close() {
    landing.hide()
    scene.visible = false
    ui.hidden = true
  }
  function goBack() {
    close()
    leave()
  }
  function open(selected: number, backLabel: string) {
    setHeader('快乐建桥', backLabel, goBack)
    driver = selected
    step = 0
    switchStyle(0)
    ui.hidden = false
    scene.visible = true
    refresh()
  }
  function frame(dt: number, time: number) {
    if (running) {
      progress += dt / (step < 5 ? 1.38 : 3.1)
      if (progress >= 1) {
        step++
        if (step === 7) saveBridge(style)
        tone(580, 0.15)
        tone(850, 0.24, 0.13)
        refresh()
      }
    }
    const travel = lifting()
      ? THREE.MathUtils.smoothstep(progress, 0.3, 0.8)
      : progress
    const t = travel * travel * (3 - 2 * travel)
    const drop = 3.1 * (1 - t)
    parts.forEach((piece, i) => {
      piece.visible = i <= step
      piece.position.x = anchors[i] + (i === step ? swing * (1 - t) : 0)
      piece.position.y = i === step ? drop : 0
      if (step === 5 && i === 3 && style === 0)
        piece.position.y =
          2.3 * Math.min(1, progress / 0.3, (1 - progress) / 0.2)
    })
    waves.forEach(
      (wave, i) =>
        (wave.position.x = Math.sin(i * 32) * 4 + 0.28 * Math.sin(time + i)),
    )
    boat.position.set(
      0,
      -2.26 + 0.06 * Math.sin(time * 3),
      step < 5 ? -10.5 : step === 5 ? -10.5 + 15.5 * t : 5,
    )
    boat.rotation.z = 0.055 * Math.sin(time * 3)
    cable.visible = step < 5
    let x = step === 7 ? -7 : 7 - 14 * t
    let reach = 3.37
    if (step < 5) {
      x = 7.2
      const target = parts[step].position.x
      const tilt = 0.335
      reach = ((x - target) / 0.91 + 1.38) / Math.cos(tilt)
      const hook = 0.08 + 0.91 * (2.49 + Math.sin(tilt) * reach - 1.29 * 0.52)
      const top = drop + (step < 2 ? -0.39 : 0.06)
      cable.position.set(target, (hook + top) / 2, 0.33)
      cable.scale.y = Math.max(0.02, hook - top)
    } else if (step === 5) x = 7
    car.renderAtSite(
      x,
      0,
      -Math.PI / 2,
      0,
      -2 * x,
      dt,
      time,
      Math.min(innerWidth / 20.8, innerHeight / 14.5),
      reach,
    )
  }
  return { open, frame, close }
}
