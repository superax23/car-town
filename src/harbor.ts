import { illustrate } from './actionArt'
import { guide } from './guidance'
import { batchStatic } from './cityWorld'
import type { vehicleSound } from './sounds'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { createCar } from './car'
import { setHeader } from './header'
import './harbor.css'

const yellow = 0xffbe24,
  red = 0xff5646,
  teal = 0x17baac,
  navy = 0x234463,
  cream = 0xfffae7,
  blue = 0x2585d9
const colors = [red, teal, yellow]
const names = ['红色', '绿色', '黄色']
type Stage = 'menu' | 'truck' | 'grab' | 'load' | 'moving' | 'sail' | 'done'
export function startHarbor(
  car: ReturnType<typeof createCar>,
  ui: HTMLElement,
  say: (s: string) => void,
  tone: (hz: number, duration?: number, delay?: number) => void,
  effect: (id: number, action: Parameters<typeof vehicleSound>[2]) => void,
  exit: () => void,
  replay: () => void,
) {
  setHeader('快乐大港口', '返回上一级', exit)
  const originalRatio = car.renderer.getPixelRatio()
  if (originalRatio > 1.5) car.renderer.setPixelRatio(1.5)
  const scene = new T.Scene()
  scene.background = new T.Color(0x8cdeff)
  const sun = new T.DirectionalLight(0xfff5da, 2.2)
  sun.position.set(6, 15, 8)
  scene.add(sun, new T.HemisphereLight(0xffffff, 0xffeddb, 1.9))
  const camera = new T.OrthographicCamera(-12, 12, 10, -10, 0.1, 160)
  const shapes = {
    block: new RoundedBoxGeometry(1, 1, 1, 2, 0.12),
    ball: new T.SphereGeometry(0.5, 16, 12),
    tube: new T.CylinderGeometry(0.5, 0.5, 1, 20),
    ring: new T.TorusGeometry(0.42, 0.095, 8, 28),
  }
  const paints = new Map<number, T.MeshStandardMaterial>()
  function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const item = new T.Group()
    item.position.set(x, y, z)
    parent.add(item)
    return item
  }
  function part(
    parent: T.Object3D,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    shape: keyof typeof shapes = 'block',
  ) {
    if (!paints.has(color))
      paints.set(color, new T.MeshStandardMaterial({ color }))
    const mesh = new T.Mesh(shapes[shape], paints.get(color))
    parent.add(mesh)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    return mesh
  }
  const port = group(scene)
  part(port, 0x30bcdc, 0, -0.32, 32, 120, 0.5, 150)
  for (let i = 0; i < 58; i++)
    part(
      port,
      i % 3 ? 0x8ae9ee : cream,
      ((i * 17) % 39) - 19,
      -0.05,
      ((i * 11) % 37) - 16,
      1 + (i % 3),
      0.06,
      0.17,
      'ball',
    )
  for (let i = -3; i <= 3; i++) {
    part(port, 0x65c99b, i * 7, -1, -28, 13, 6 + Math.cos(i) * 3, 11, 'ball')
    for (let n = -1; n <= 1; n++)
      part(
        port,
        cream,
        i * 10 + n * 1.4,
        10 + Math.sin(i * 3) * 3,
        -20,
        4,
        2 - Math.abs(n) * 0.8,
        2,
        'ball',
      )
  }
  const light = group(port, 7, 0, -16)
  part(light, 0x88cf65, 0, 0, 0, 6, 2, 4, 'ball')
  for (let n = 0; n < 4; n++)
    part(
      light,
      n % 2 ? red : cream,
      0,
      1.5 + n,
      0,
      1.8 - 0.15 * n,
      1.03,
      1.8 - 0.15 * n,
      'tube',
    )
  part(light, yellow, 0, 5.4, 0, 1.24, 0.91, 1.24, 'tube')
  part(light, red, 0, 6, 0, 1.93, 0.52, 1.93, 'tube')
  const dock = group(port, -10, 0, 0)
  part(dock, 0xcb8651, 0, 0.29, 0, 18, 0.99, 6)
  part(dock, 0xffd68f, 0, 0.84, 0, 18, 0.2, 6)
  for (let i = 0; i < 6; i++)
    part(dock, navy, -7 + i * 2.9, 0.42, 3.04, 0.92, 0.92, 0.92, 'ring')
  const beacon = part(light, cream, 0, 5.4, 0.64, 0.44, 0.44, 0.44, 'ball')
  const ship = group(scene, 5, 0.1, 0)
  part(ship, navy, 0, 0.5, 0, 11.5, 1.26, 4)
  part(ship, red, 0, 1.04, 0, 11.65, 0.36, 4.12)
  part(ship, cream, 0, 1.32, 0, 11.66, 0.29, 4.16)
  part(ship, cream, -4, 2.73, -1.45, 2.34, 2.75, 1.11)
  part(ship, blue, -4, 4.24, -1.45, 2.64, 0.35, 1.37)
  part(ship, red, -4.57, 4.74, -1.49, 0.59, 0.84, 0.6, 'tube')
  for (const x of [-4.62, -4, -3.38])
    part(ship, navy, x, 3.43, -0.85, 0.48, 0.67, 0.13)
  for (let i = 0; i < 8; i++)
    part(
      ship,
      i % 3 ? cream : yellow,
      -4.8 + i * 1.35,
      0.56,
      2.04,
      0.41,
      0.41,
      0.41,
      'ball',
    )
  const wake = Array.from({ length: 12 }, (_, i) =>
    part(ship, cream, -6, 0.18, i % 2 ? 1.8 : -1.8, 1, 0.18, 0.58, 'ball'),
  )
  const flag = group(ship, 3.7, 1.5, -1.5)
  part(flag, navy, 0, 1.62, 0, 0.11, 3.24, 0.11)
  const pennant = part(flag, red, -0.68, 2.85, 0, 1.38, 0.76, 0.12)
  const slots = [-3.6, 0, 3.6].map((x, i) =>
    part(ship, colors[i], x, 1.54, 0.36, 3.25, 0.14, 2.55),
  )
  const truck = group(scene, -6, 0, 0)
  part(truck, navy, 0, 1.48, 0, 7.1, 0.37, 2.55)
  part(truck, yellow, 0, 1.87, 0, 7.3, 0.38, 2.6)
  part(truck, blue, 2.38, 2.61, 0, 2.27, 2.67, 2.52)
  part(truck, 0x79e4ff, 2.4, 3.25, 0, 2.33, 1.08, 2.58)
  part(truck, cream, 2.36, 3.99, 0, 2.41, 0.32, 2.71)
  for (const x of [-2.6, -1, 2.25]) {
    part(truck, navy, x, 1.55, 1.32, 1.34, 1.34, 0.51, 'ball')
    part(truck, cream, x, 1.55, 1.56, 0.78, 0.78, 0.16, 'ball')
  }
  for (const x of [2, 2.8])
    part(truck, navy, x, 3.25, 1.31, 0.18, 0.33, 0.1, 'ball')
  const rail = group(port, 0, 10.1, 0)
  for (const x of [-10.7, 10.7]) {
    part(rail, yellow, x, -5, -2.6, 0.88, 10.4, 0.9)
    part(rail, navy, x, -9.8, -2.6, 1.42, 1.45, 1.64)
    part(rail, yellow, x, -0.35, -1, 1, 1.32, 4)
  }
  part(rail, yellow, 0, 0, 0, 22.23, 1.04, 1.3)
  for (let i = -9; i <= 9; i++)
    part(rail, navy, i, 0, 0.68, 0.32, 0.92, 0.06).rotation.z = -0.5
  const trolley = group(scene, -7.15, 10, 0)
  part(trolley, red, 0, 0, 0.3, 2.4, 1.73, 1.76)
  part(trolley, cream, 0, 0, 1.17, 1.5, 0.79, 0.12)
  const ropes = [-0.54, 0.54].map((x) =>
    part(trolley, navy, x, 0, 0, 0.09, 1, 0.09),
  )
  const hook = group(scene, -7.15, 7, 0)
  part(hook, yellow, 0, 0.28, 0, 2.39, 0.58, 0.94)
  for (const x of [-1.1, 1.1]) part(hook, navy, x, 0.04, 0, 0.26, 0.67, 0.96)
  part(hook, red, 0, 0.28, 0.5, 0.88, 0.34, 0.13)
  for (const fixed of [port, rail, dock, truck])
    batchStatic(fixed, Object.values(shapes))
  const loaded = new Set<number>()
  const title = document.createElement('div')
  title.className = 'route-strip'
  const controls = document.createElement('div')
  controls.className = 'ride-actions dock-actions'
  const field = document.createElement('div')
  field.className = 'dock-field'
  const cue = document.createElement('span')
  cue.className = 'dock-cue'
  ui.append(field, title, controls, cue)
  let stage: Stage = 'menu',
    mode = 0,
    time = 0,
    index = 0,
    width = 24,
    height = 20
  let cargo: T.Group
  let motion: ((dt: number) => void) | undefined
  let pointer:
    | {
        id: number
        x: number
        y: number
        hx: number
        hy: number
        dragged: boolean
      }
    | undefined
  const order = [0, 1, 2]
  for (let i = order.length - 1; i > 0; i--) {
    const other = Math.floor(Math.random() * (i + 1))
    const color = order[i]
    order[i] = order[other]
    order[other] = color
  }
  const pickup = -7.15
  const base = () => (mode === 2 ? 1.87 : 1.64)
  const slotX = (i: number) => ship.position.x + slots[i].position.x
  function instruction(message: string) {
    title.textContent = message
    say(message)
  }
  function transition(next: Stage) {
    ui.querySelector('.ship-horn')?.remove()
    stage = next
    controls.replaceChildren()
    cue.hidden = true
    pointer = undefined
  }
  function button(name: string, run: () => void) {
    const node = document.createElement('button')
    illustrate(node, name)
    node.onclick = () => {
      if (node.isConnected) run()
    }
    controls.append(node)
    return node
  }
  function animate(
    duration: number,
    pose: (t: number) => void,
    finish: () => void,
  ) {
    transition('moving')
    let elapsed = 0
    motion = (dt) => {
      elapsed += dt
      const u = Math.min(1, elapsed / duration)
      pose(u * u * (3 - 2 * u))
      if (u === 1) {
        motion = undefined
        finish()
      }
    }
  }
  function makeCargo() {
    cargo = group(scene)
    const color = colors[order[index]]
    if (mode === 2) {
      part(cargo, color, 0, 0.7, 0, 2.92, 0.98, 1.54)
      part(cargo, 0x7fdef3, -0.1, 1.32, 0, 1.94, 0.84, 1.39)
      part(cargo, cream, -0.1, 1.75, 0, 2, 0.2, 1.52)
      for (const x of [-0.91, 0.91]) {
        part(cargo, navy, x, 0.44, 0.77, 0.85, 0.85, 0.32, 'ball')
        part(cargo, cream, x, 0.44, 0.92, 0.43, 0.43, 0.1, 'ball')
      }
    } else {
      part(cargo, color, 0, 0.82, 0, 3.03, 1.63, 1.96)
      for (let j = -3; j <= 3; j++)
        part(cargo, color, j * 0.4, 0.82, 1, 0.18, 1.4, 0.11)
      for (const x of [-1.41, 1.41])
        part(cargo, cream, x, 0.82, 1, 0.11, 1.53, 0.14)
    }
  }
  function readyTruck() {
    transition('truck')
    instruction('请货车开进来')
    button('货车进港', () => {
      makeCargo()
      effect(3, 'start')
      const before = hook.position.x
      animate(
        1.6,
        (t) => {
          truck.position.x = -17 + 11 * t
          cargo.position.set(truck.position.x - 1.15, 2.06, 0)
          hook.position.x = before + (pickup - before) * t
        },
        () => readyHook(false),
      )
    })
  }
  function readyHook(carry: boolean) {
    transition(carry ? 'load' : 'grab')
    cue.textContent = '↓'
    cue.setAttribute('aria-hidden', 'true')
    cue.hidden = carry && mode === 1
    instruction(
      carry
        ? mode === 1
          ? '找找和货物颜色一样的船位'
          : '拖到船上的空位'
        : '拖下吊钩，吊起货物',
    )
    function screen(x: number, y: number): [number, number] {
      const point = new T.Vector3(x, y, 0).project(camera)
      return [
        ((point.x + 1) * innerWidth) / 2,
        ((1 - point.y) * innerHeight) / 2,
      ]
    }
    if (carry && mode === 1) {
      // Keep tap and drag equivalent. Neither reveals the matching slot.
      names.forEach((name, i) => {
        const slot = button(name + '船位', () => {
          if (i === targetSlot()) drop(i)
          else instruction('找找' + names[order[index]] + '船位')
        })
        slot.classList.add('dock-color')
        slot.style.setProperty('--cargo', '#' + colors[i].toString(16))
        slot.disabled = loaded.has(i)
      })
      return
    }
    const helper = button(carry ? '放到船上' : '挂上吊钩', assist)
    guide(helper, {
      from: () => screen(hook.position.x, hook.position.y),
      to: () => screen(carry ? slotX(targetSlot()) : pickup, carry ? 2.2 : 3.6),
      voice: carry ? '拖到船上' : '往下拖吊钩',
    })
  }
  function targetSlot() {
    return mode === 1 ? order[index] : slots.findIndex((_, i) => !loaded.has(i))
  }
  function setHook(x: number, y: number) {
    hook.position.set(x, y, 0)
    if (stage === 'load' || (stage === 'moving' && cargo?.parent === hook))
      cargo.rotation.z = 0.045 * Math.sin(time * 4)
  }
  function reach(x: number, y: number, finish: () => void) {
    const start = hook.position.clone()
    animate(
      0.42 + Math.abs(start.x - x) * 0.045,
      (t) => setHook(start.x + (x - start.x) * t, start.y + (y - start.y) * t),
      finish,
    )
  }
  function assist() {
    if (stage === 'grab') grab()
    else if (stage === 'load') drop(targetSlot())
  }

  function grab() {
    effect(7, 'work')
    reach(pickup, 2.06 + base(), () => {
      hook.attach(cargo)
      tone(650)
      reach(pickup, 7, () => readyHook(true))
    })
  }
  function drop(slot: number) {
    const x = slotX(slot)
    reach(x, 7, () =>
      reach(x, ship.position.y + 1.62 + base(), () => {
        ship.add(cargo)
        cargo.rotation.z = 0
        cargo.position.set(slots[slot].position.x, 1.62, 0.36)
        loaded.add(slot)
        tone(860)
        index++
        reach(x, 7, () => {
          animate(
            0.95,
            (t) => (truck.position.x = -6 - 12 * t),
            () => {
              if (index < 3) return readyTruck()
              transition('sail')
              instruction('装好啦，按响汽笛！')
              const sail = button('开船啦', () => {
                effect(6, 'ship')
                animate(
                  3,
                  (t) => (ship.position.x = 5 + 24 * t),
                  () => {
                    transition('done')
                    instruction('货船出海啦！')
                    button('回工地', exit)
                    button('再玩一次', replay)
                  },
                )
              })
              const whistle = document.createElement('button')
              illustrate(whistle, '按喇叭')
              whistle.setAttribute('aria-label', '船上汽笛')
              whistle.classList.add('ship-horn')
              whistle.onclick = () => sail.click()
              cue.after(whistle)
              guide(whistle, { voice: '按响汽笛吧' })
            },
          )
        })
      }),
    )
  }
  field.onpointerdown = (e) => {
    if (!e.isPrimary || pointer || !(stage === 'grab' || stage === 'load'))
      return
    field.setPointerCapture(e.pointerId)
    pointer = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      hx: hook.position.x,
      hy: hook.position.y,
      dragged: false,
    }
  }
  field.onpointermove = (e) => {
    if (!pointer || pointer.id !== e.pointerId) return
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y
    if (Math.hypot(dx, dy) < 8 && !pointer.dragged) return
    pointer.dragged = true
    const x = Math.max(-9, Math.min(9, pointer.hx + (dx * width) / innerWidth))
    const floor =
      stage === 'grab' ? 2.06 + base() : x < -0.4 ? 6.3 : 1.62 + base()
    setHook(
      x,
      Math.min(8, Math.max(floor, pointer.hy - (dy * height) / innerHeight)),
    )
  }
  field.onpointercancel = () => {
    if (pointer) setHook(pointer.hx, pointer.hy)
    pointer = undefined
  }
  field.onpointerup = (e) => {
    if (!pointer || pointer.id !== e.pointerId) return
    const dragged = pointer.dragged
    const origin = pointer
    pointer = undefined
    const point = new T.Vector3(
      (e.clientX / innerWidth) * 2 - 1,
      1 - (2 * e.clientY) / innerHeight,
      0,
    ).unproject(camera)
    const x = dragged ? hook.position.x : point.x
    if (stage === 'grab') {
      if (Math.abs(x - pickup) < 2.1 && (!dragged || hook.position.y < 5.55))
        grab()
      else {
        setHook(origin.hx, origin.hy)
        instruction('对准货物，向下拖')
      }
    } else if (stage === 'load') {
      const slot = slots.findIndex((_, i) => Math.abs(x - slotX(i)) < 1.8)
      if (
        slot >= 0 &&
        !loaded.has(slot) &&
        (mode !== 1 || slot === targetSlot())
      )
        drop(slot)
      else {
        setHook(origin.hx, origin.hy)
        instruction(
          mode === 1
            ? '找找' + names[order[index]] + '船位'
            : '找找空位，拖到货船上',
        )
      }
    }
  }
  function frame(dt: number) {
    if (document.hidden) return
    time += dt
    motion?.(dt)
    ship.position.y = 0.11 + 0.085 * Math.sin(time * 2)
    ship.rotation.z = 0.009 * Math.sin(time * 1.7)
    beacon.scale.setScalar(0.42 + 0.12 * Math.sin(time * 3))
    pennant.rotation.y = 0.24 * Math.sin(time * 5)
    wake.forEach((bubble, i) => {
      const age = (time * 1.25 + i * 0.23) % 1
      bubble.visible = ship.position.x > 5
      bubble.position.x = -5.5 - age * 4
      bubble.position.z = (i % 2 ? 1 : -1) * (1.5 + age)
      bubble.scale.set(1.44 * (1 - age), 0.24, 0.68 * (1 - age))
    })
    trolley.position.x = hook.position.x
    for (const rope of ropes) {
      rope.scale.y = 10 - hook.position.y
      rope.position.y = -rope.scale.y / 2
    }
    const aspect = innerWidth / innerHeight
    width = Math.max(23.6, 21 * aspect)
    height = width / aspect
    Object.assign(camera, {
      left: -width / 2,
      right: width / 2,
      top: height / 2,
      bottom: -height / 2,
    })
    camera.position.set(0, 16, 47)
    camera.lookAt(0, 5.1, 0)
    camera.updateProjectionMatrix()
    car.renderer.render(scene, camera)
    if (stage === 'sail') {
      const whistle = ui.querySelector<HTMLElement>('.ship-horn')!
      const point = new T.Vector3(0.5, 5.35, -1.4).project(camera)
      whistle.style.left = ((point.x + 1) * innerWidth) / 2 + 'px'
      whistle.style.top = ((1 - point.y) * innerHeight) / 2 + 'px'
    }
    if (!cue.hidden) {
      const point =
        stage === 'grab'
          ? new T.Vector3(pickup, 5, 0)
          : new T.Vector3(slotX(targetSlot()), 4.2, 0)
      point.project(camera)
      cue.style.left = ((point.x + 1) * innerWidth) / 2 + 'px'
      cue.style.top = ((1 - point.y) * innerHeight) / 2 + 'px'
    }
  }
  truck.position.x = -18
  transition('menu')
  instruction('选个装船任务吧')
  for (const [i, name] of ['自由吊装', '颜色配对', '运汽车'].entries())
    button(name, () => {
      mode = i
      slots.forEach((slot) => (slot.visible = mode === 1))
      readyTruck()
    })
  return {
    frame,
    dispose() {
      if (originalRatio > 1.5) car.renderer.setPixelRatio(originalRatio)
      scene.traverse((node) => {
        if (node instanceof T.InstancedMesh) {
          node.dispose()
          node.material.dispose()
        }
      })
      paints.forEach((m) => m.dispose())
      Object.values(shapes).forEach((g) => g.dispose())
    },
  }
}
