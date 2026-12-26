import { describe, type Speak } from './english'
import { finishTrip, rescueTasks } from './cityResults'
import { seeVehicle } from './progress'
import { illustrate, actionArt } from './actionArt'
import { guide, celebrate } from './guidance'
import type { vehicleSound } from './sounds'
import type { DestinationArt } from './destination'
import * as T from 'three'
import { passenger } from './passengers'
import {
  cityWorld,
  blockLength,
  crossingBeforeStop,
  curbZ,
  riders,
  facePoint,
  walkTo,
  nearestMarker,
} from './cityWorld'
import { setHeader } from './header'
import { travel } from './condition'
import { fleet, palette, paintIndex } from './fleet'
import type { createCar } from './car'
import './cityJobs.css'

const jobs = {
  fire: [1, '消防救援'],
  garbage: [16, '垃圾清运'],
  sprinkle: [15, '洒水清洁'],
  medic: [2, '动物救护'],
  police: [8, '小小交通警察'],
  parcel: [19, '快递配送'],
  lost: [20, '寻找小动物'],
  tow: [18, '拖车救援'],
} as const
type Job = keyof typeof jobs
export function isJob(key: string): key is Job {
  return Object.prototype.hasOwnProperty.call(jobs, key)
}
type Point = [number, number, number]
type RightOfWay = 'horizontal' | 'vertical' | 'pedestrians' | 'none'
const red = 0xff493f,
  gold = 0xffbb19,
  green = 0x23b887,
  blue = 0x278bde,
  ice = 0x52defb,
  ink = 0x243953,
  white = 0xfff7e4
const smooth = (t: number) => t * t * (3 - 2 * t)
const random = (n: number) => Math.floor(Math.random() * n)

export function startJob(
  key: Job,
  car: ReturnType<typeof createCar>,
  ui: HTMLElement,
  say: Speak,
  tone: (hz: number, duration?: number, delay?: number) => void,
  effect: (id: number, action: Parameters<typeof vehicleSound>[2]) => void,
  exit: () => void,
  replay: () => void,
) {
  const [id, title] = jobs[key]
  const isRescue = rescueTasks.some((task) => task === key)
  seeVehicle(id)
  let outcome = 0
  setHeader(title, '返回上一级', exit)
  const world = cityWorld(
    car,
    id,
    key === 'police' ? ['街区', '公交站', '停车场'] : ['街区', '小镇'],
  )
  const { group, part, vehicle, scene, view, person } = world
  vehicle.clear()
  const paints: T.Material[] = []
  function modelFor(index: number, color: string) {
    const model = car.raceModel(index, color)
    const coat = car.paint.clone()
    paints.push(coat)
    model.model.traverse((obj) => {
      if (obj instanceof T.Mesh && obj.material === car.paint)
        obj.material = coat
    })
    return model
  }
  const truck = modelFor(id, palette[paintIndex(id)])
  vehicle.add(truck.model)
  truck.model.rotation.y = Math.PI / 2
  truck.model.scale.setScalar(1.13)
  vehicle.position.z = 3.8
  const spot = group(scene)
  const label = document.createElement('div')
  label.className = 'route-strip'
  const controls = document.createElement('div')
  controls.className = 'ride-actions job-actions'
  const overlay = document.createElement('div')
  overlay.className = 'city-markers'
  ui.append(label, controls, overlay)
  const pins = new Map<HTMLButtonElement, T.Object3D>()
  let time = 0,
    speed = 1,
    active = true
  let rightOfWay: RightOfWay = 'horizontal'
  let walkSignal: { element: HTMLElement; position: Point } | undefined
  let motion: ((dt: number) => void) | undefined
  let tick: ((dt: number) => void) | undefined
  const flash = group(vehicle, 0.63, 3.32, 0)
  for (const side of [-1, 1])
    part(
      flash,
      'ball',
      side < 0 ? red : blue,
      0,
      0,
      side * 0.53,
      0.52,
      0.48,
      0.56,
    )
  let siren = false
  function frame(dt: number) {
    if (document.hidden) return
    time += dt
    motion?.(dt * speed)
    tick?.(dt)
    flash.visible = siren && Math.sin(time * 14) > 0
    truck.roll(world.drivingDistance)
    world.draw(time, rightOfWay !== 'horizontal')
    if (walkSignal) {
      const [x, y] = world.project(...walkSignal.position)
      walkSignal.element.style.left = x + 'px'
      walkSignal.element.style.top = y + 'px'
      walkSignal.element.hidden = false
    }
    for (const [node, obj] of pins) {
      const [x, y] = project(obj)
      const margin = node.offsetWidth / 2 + 5
      node.style.left =
        Math.max(margin, Math.min(innerWidth - margin, x)) + 'px'
      node.style.top = Math.max(53, Math.min(innerHeight - 38, y)) + 'px'
    }
  }
  function project(obj: T.Object3D) {
    return world.project(...obj.getWorldPosition(new T.Vector3()).toArray())
  }
  function clear() {
    pins.clear()
    controls.replaceChildren()
    overlay.replaceChildren()
    speed = 1
  }
  let wanted: HTMLElement | undefined
  function prompt(text: string) {
    label.textContent = text
    if (text.includes('色包裹') || text.includes('色的小屋')) {
      const color = text.includes('红') ? '红' : '蓝'
      label.insertAdjacentHTML(
        'afterbegin',
        actionArt(color + (text.includes('包裹') ? '包裹' : '屋')),
      )
    }
    if (wanted && !walkSignal) label.prepend(wanted)
    say(text)
  }
  function button(
    text: string,
    click: (event: MouseEvent) => void,
    target?: T.Object3D,
  ) {
    const node = document.createElement('button')
    illustrate(node, text)
    node.onclick = (event) => {
      if (active && node.isConnected) click(event)
    }
    if (target) {
      pins.set(node, target)
      node.classList.add('job-pin')
      overlay.append(node)
    } else controls.append(node)
    return node
  }
  // Put the touch area on the model without covering it with a text button.
  function rescueTarget(text: string, names: string[], targets: T.Object3D[]) {
    clear()
    prompt(text)
    return new Promise<number>((resolve) => {
      const hits = targets.map((target, index) => {
        const hit = button(
          '',
          (event) => {
            const selected = nearestMarker(event, hits)
            clear()
            label.textContent = ''
            tone(720)
            resolve(selected)
          },
          target,
        )
        hit.classList.add('rescue-target')
        if (key === 'tow') hit.classList.add('tow-hit')
        if (targets.length > 1) hit.classList.add('flame-hit')
        hit.setAttribute('aria-label', names[index])
        if (index === Math.floor(targets.length / 2))
          guide(hit, { voice: text })
        return hit
      })
    })
  }
  function choose(
    text: string,
    names: string[],
    targets?: T.Object3D[],
    suggested?: number,
    trafficLights?: T.Object3D[],
  ) {
    clear()
    prompt(text)
    return new Promise<number>((resolve) => {
      if (names.length === 1 && names[0] === text) label.textContent = ''
      names.forEach((name, i) => {
        const option = button(
          name,
          () => {
            if (names.length === 1 || suggested === i) celebrate(option)
            clear()
            tone(620)
            resolve(i)
          },
          targets?.[i],
        )
        if (trafficLights) {
          const pin = button('', () => option.click(), trafficLights[i])
          pin.setAttribute('aria-label', i ? '向上的红绿灯' : '向右的红绿灯')
          pin.classList.add('signal-choice')
        }
        if (names.length === 1) guide(option, { voice: name })
      })
    })
  }
  async function action(name: string, hint = name) {
    await choose(hint, [name])
  }
  function tween(seconds: number, pose: (t: number) => void) {
    let elapsed = 0
    return new Promise<void>((resolve) => {
      motion = (dt) => {
        elapsed += dt
        pose(smooth(Math.min(1, elapsed / seconds)))
        if (elapsed >= seconds) {
          motion = undefined
          resolve()
        }
      }
    })
  }
  function move(obj: T.Object3D, to: Point, duration = 1) {
    const start = obj.position.clone()
    const end = new T.Vector3(...to)
    return tween(duration, (t) => obj.position.lerpVectors(start, end, t))
  }
  function actor(kind: number, parent: T.Object3D, ...pos: Point) {
    const animal = person(kind)
    parent.add(animal.actor)
    animal.actor.position.set(...pos)
    return animal.actor
  }
  function bar(
    parent: T.Object3D,
    color: number,
    a: Point,
    b: Point,
    width = 0.15,
  ) {
    const delta = new T.Vector3(...b).sub(new T.Vector3(...a))
    const beam = part(
      parent,
      'round',
      color,
      0,
      0,
      0,
      width,
      width,
      delta.length(),
    )
    beam.position.set(...a).addScaledVector(delta, 0.5)
    beam.quaternion.setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      delta.normalize(),
    )
    return beam
  }
  function house(x: number, color: number, clinic = false) {
    world.traffic.forEach((auto) => (auto.visible = false))
    part(spot, 'box', 0xffdfaa, 0, 0.04, -6, 24, 0.1, 9.5)
    const home = group(spot, x, 0, -7)
    part(home, 'round', white, 0, 2, 0, 4, 4, 3)
    part(home, 'roof', color, 0, 4.45, 0, 4.6, 2, 4.4).rotation.y = Math.PI / 4
    part(home, 'round', color, 0, 1, 1.52, 1.5, 2.2, 0.2)
    for (const side of [-1, 1])
      part(home, 'round', ice, side * 1.35, 2, 1.52, 0.8, 1, 0.2)
    if (clinic)
      for (const i of [0, 1])
        part(
          home,
          'box',
          red,
          0,
          3.25,
          1.6,
          i ? 0.42 : 1.5,
          i ? 1.5 : 0.42,
          0.2,
        )
    return home
  }
  function tree(x: number, z: number) {
    const plant = group(spot, x, 0.2, z)
    part(plant, 'wheel', 0x9e6648, 0, 1, 0, 0.48, 2, 0.48)
    for (const side of [-1, 1])
      part(
        plant,
        'ball',
        side === 1 ? green : 0x91d44e,
        side * 0.42,
        2.6 + side * 0.31,
        0,
        2,
        2.5,
        2,
      )
    return plant
  }
  function dock(offset = 0, reverse = false) {
    spot.position.copy(vehicle.position)
    spot.position.y = 0
    view.offset = offset
    view.reverse = reverse
    view.width = 14
  }
  dock()
  // The car and pedestrian signals share one phase. All lanes stay stopped
  // until the last walker is on the opposite sidewalk.
  function crossingSignals(
    position: Point,
    updateLanes?: (phase: RightOfWay) => void,
  ) {
    const element = document.createElement('div')
    element.className = 'walk-signal'
    element.hidden = true
    const promptClass = view.overhead ? 'junction-prompt' : 'crossing-prompt'
    label.classList.add(promptClass)
    element.setAttribute('role', 'img')
    element.innerHTML = `<svg aria-hidden="true" viewBox="0 0 36 42" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
      <g class="stand"><circle cx="18" cy="6" r="4" fill="currentColor" stroke="none"/>
        <path d="M10 22V14Q18 11 26 14V22M18 14V24M14 23V37M22 23V37"/>
      </g>
      <g class="walk"><circle cx="21" cy="6" r="4" fill="currentColor" stroke="none"/>
        <path d="M6 21L12 14L20 13L25 21L31 22M20 13L16 24L24 28L27 37M16 24L12 32L5 36"/>
      </g>
    </svg>`
    ui.append(element)
    walkSignal = { element, position }
    function allow(phase: RightOfWay) {
      rightOfWay = phase
      updateLanes?.(phase)
      const walking = phase === 'pedestrians'
      element.classList.toggle('go', walking)
      element.setAttribute('aria-label', walking ? '行人绿灯' : '行人红灯')
    }
    allow('horizontal')
    async function cross(walkers: T.Group[], side: number) {
      allow('none')
      await tween(0.45, () => {})
      allow('pedestrians')
      prompt('行人绿灯，走斑马线')
      await tween(0.4, () => {})
      const start = walkers.map((walker) => walker.position.clone())
      const distance =
        Math.abs(start[0].z) + Math.abs(start[start.length - 1].z)
      await tween(walkers.length === 1 ? 2.8 : 3.3, (t) => {
        walkers.forEach((walker, i) => {
          walker.position.z = start[i].z - side * distance * t
          walker.position.y =
            start[i].y + 0.12 * Math.abs(Math.sin(t * 12 * Math.PI))
        })
      })
      allow('none')
      label.textContent = ''
      await tween(0.4, () => {})
    }
    function remove() {
      label.classList.remove(promptClass)
      element.remove()
      walkSignal = undefined
    }
    return { allow, cross, remove }
  }
  // Only the outbound trip may get a crossing event. The return trip stays short.
  const crossingEvent = random(3)
  async function yieldAtCrossing(start: number) {
    const crossing = start + blockLength - crossingBeforeStop
    const side = crossingEvent === 1 ? 1 : -1
    const walker = actor(random(4), scene, crossing, 0.22, side * 6.6)
    facePoint(walker, crossing, 0)
    const lights = crossingSignals([crossing + 2, 0.2, -curbZ])
    const offset = view.offset
    await tween(1.7, (t) => {
      vehicle.position.x = start + 19 + 8 * t
      view.offset = offset + 3 * t
    })
    // Let any oncoming car already on the stripes clear them before the walk.
    await new Promise<void>((resolve) => {
      const previous = tick
      tick = (dt) => {
        previous?.(dt)
        if (!world.crossingClear(crossing)) return
        lights.allow('none')
        tick = previous
        resolve()
      }
    })
    if (!isRescue) await action('礼让行人', '小车停稳，等行人绿灯')
    await lights.cross([walker], side)
    tone(720)
    lights.allow('horizontal')
    if (isRescue) prompt('车行绿灯，出发！')
    else await action('绿灯出发', '车行绿灯，出发！')
    await tween(2.8, (t) => {
      vehicle.position.x = start + 27 + (blockLength - 36) * t
      view.offset = offset + 3 * (1 - t)
    })
    lights.remove()
    walker.removeFromParent()
  }
  async function drive(
    place: string,
    offset = 0,
    reverse = false,
    art?: DestinationArt,
  ) {
    // Accepting a rescue or choosing the target already starts the trip.
    if (isRescue) clear()
    else await action('出发', '前往' + place)
    spot.clear()
    world.traffic.forEach((auto) => (auto.visible = true))
    view.reverse = false
    view.offset = 1
    view.overhead = false
    view.width = 15
    view.height = 1.35
    effect(id, 'start')
    const start = vehicle.position.x
    const startZ = vehicle.position.z
    world.view.yielding = siren
    prompt('开往' + place)
    if (!isRescue || start === 0) {
      button('按喇叭', () => effect(id, 'horn'))
      const pedal = button('加速', () => {
        speed = speed === 1 ? 1.65 : 1
        illustrate(pedal, speed === 1 ? '加速' : '慢一点')
      })
    }
    let namedVehicle = start !== 0
    await tween(isRescue && start !== 0 ? 2.2 : 3, (t) => {
      if (!namedVehicle && t >= 0.5) {
        namedVehicle = true
        describe(say, fleet[id].english)
      }
      vehicle.position.x = start + 19 * t
      vehicle.position.z = startZ + (2 - startZ) * Math.min(1, t * 5)
    })
    clear()
    if (start === 0 && crossingEvent && key !== 'police' && !siren)
      await yieldAtCrossing(start)
    if (start === 0 && key !== 'sprinkle') {
      label.textContent = '开往' + place
      await world.navigate(place, controls, say, tone, art)
    }
    // Switch directly from navigation to the parked vehicle and its task.
    vehicle.position.x = start + blockLength
    vehicle.position.z = 3.8
    world.view.yielding = false
    dock(offset, reverse)
    label.textContent = ''
    tone(780)
  }
  function operate(
    name: string,
    direction: '↑' | '↓' | '→' | '按住',
    anchor: T.Object3D,
    seconds: number,
    pose: (fraction: number) => void,
  ) {
    clear()
    prompt(direction === '按住' ? '按住压一压' : name)
    return new Promise<void>((resolve) => {
      let start: PointerEvent | undefined
      let fraction = 0
      const pin = button(direction, finish, anchor)
      guide(pin, {
        gesture: direction,
        voice: direction === '按住' ? '按住这里' : name,
      })
      pin.classList.add('drag-handle')
      pin.setAttribute(
        'aria-label',
        direction === '按住' ? '按住压缩' : '拖动' + name,
      )
      const helper = button(name, finish)
      function update(value: number) {
        fraction = value
        pin.classList.toggle('ready', value >= 0.7)
        helper.style.setProperty('--travel', value * 100 + '%')
        pose(value)
      }
      helper.classList.add('machine-progress')
      function finish() {
        if (!pin.isConnected) return
        motion = undefined
        celebrate(pin)
        clear()
        effect(id, 'machine')
        const from = fraction
        tween(Math.max(0.1, seconds * (1 - from)), (t) =>
          pose(from + (1 - from) * t),
        ).then(resolve)
      }
      pin.onclick = (e) => {
        if (e.detail === 0 && !start) finish()
      }
      pin.onpointerdown = (e) => {
        if (!e.isPrimary || start) return
        start = e
        pin.setPointerCapture(e.pointerId)
        if (direction === '按住')
          motion = (dt) => {
            update(Math.min(1, fraction + dt / seconds))
            if (fraction === 1) finish()
          }
      }
      pin.onpointermove = (e) => {
        if (!start || start.pointerId !== e.pointerId || direction === '按住')
          return
        const distance =
          direction === '→'
            ? e.clientX - start.clientX
            : (e.clientY - start.clientY) * (direction === '↑' ? -1 : 1)
        const travel = Math.min(120, Math.min(innerWidth, innerHeight) * 0.23)
        update(Math.max(0, Math.min(1, distance / travel)))
      }
      function reset() {
        motion = undefined
        start = undefined
        update(0)
      }
      pin.onlostpointercapture = () => {
        if (start && pin.isConnected) reset()
      }
      pin.onpointercancel = reset
      pin.onpointerup = (e) => {
        if (start?.pointerId !== e.pointerId) return
        const origin = start
        start = undefined
        if (
          fraction >= 0.7 ||
          Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY) < 9
        )
          finish()
        else reset()
      }
    })
  }
  function drag(name: string, obj: T.Object3D, to: Point) {
    prompt('拖到箭头，也可以点一下')
    const from = obj.position.clone()
    const end = new T.Vector3(...to)
    const goal = group(obj.parent!, ...to)
    return new Promise<void>((resolve) => {
      const node = button(name, complete, obj)
      const ring = button('↓', complete, goal)
      ring.classList.add('drop-goal')
      ring.setAttribute('aria-label', '放到这里')
      guide(node, { to: ring })
      node.classList.add('drag-handle')
      let busy = false
      function complete() {
        if (busy) return
        busy = true
        celebrate(ring)
        clear()
        goal.removeFromParent()
        tone(720)
        move(obj, to, 0.55).then(resolve)
      }
      // Keep taps accessible, but a deliberate drag has to reach its target.
      let pointer:
        | {
            id: number
            x: number
            y: number
            dx: number
            dy: number
            dragged: boolean
          }
        | undefined
      node.onclick = (e) => {
        if (e.detail === 0 && !pointer) complete()
      }
      node.onpointerdown = (e) => {
        if (pointer || busy || !e.isPrimary) return
        node.setPointerCapture(e.pointerId)
        const [x, y] = project(obj)
        const [tx, ty] = project(goal)
        pointer = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          dx: tx - x,
          dy: ty - y,
          dragged: false,
        }
      }
      function track(e: PointerEvent) {
        if (!pointer || e.pointerId !== pointer.id) return
        const dx = e.clientX - pointer.x,
          dy = e.clientY - pointer.y
        if (Math.hypot(dx, dy) > 9) pointer.dragged = true
        const length = Math.hypot(pointer.dx, pointer.dy)
        const gap = Math.hypot(dx - pointer.dx, dy - pointer.dy)
        const [x, y] = project(goal)
        const near =
          Math.min(gap, Math.hypot(x - e.clientX, y - e.clientY)) <
          Math.min(48, Math.max(15, length * 0.42))
        if (pointer.dragged)
          obj.position.lerpVectors(
            from,
            end,
            Math.max(0, 1 - gap / Math.max(length, 1)),
          )
        ring.classList.toggle('in-range', near)
        return near
      }
      function cancel() {
        pointer = undefined
        obj.position.copy(from)
        ring.classList.remove('in-range')
      }
      node.onpointermove = track
      node.onlostpointercapture = () => {
        if (pointer) cancel()
      }
      node.onpointercancel = cancel
      node.onpointerup = (e) => {
        if (!pointer || pointer.id !== e.pointerId) return
        const near = track(e)
        if (!pointer.dragged || near) {
          pointer = undefined
          complete()
        } else {
          cancel()
          say('再试试，拖到箭头这里')
        }
      }
    })
  }
  async function spray(
    source: T.Object3D,
    targets: T.Object3D[],
    onWet: (i: number, t: number) => void,
    firstFlame?: number,
  ) {
    const clean = firstFlame === undefined
    const stream = group(scene)
    const drops = Array.from({ length: 30 }, (_, i) =>
      part(stream, 'ball', i % 4 ? ice : white, 0, 0, 0, 0.22, 0.22, 0.22),
    )
    const remain = targets.map(() => 1)
    let water = 100
    const gauge = document.createElement('progress')
    gauge.max = 100
    gauge.value = 100
    gauge.className = 'water-level'
    gauge.setAttribute('aria-label', '水量')
    ui.append(gauge)
    const start = new T.Vector3(),
      end = new T.Vector3()
    const directions = ['左喷头', '右喷头']
    let target = firstFlame ?? -1,
      held = false
    let aim = 0
    const area = document.createElement('div')
    area.className = 'spray-area'
    ui.prepend(area)
    function point(e: PointerEvent) {
      let nearest = Infinity
      targets.forEach((obj, i) => {
        if (remain[i] <= 0) return
        const [x, y] = project(obj)
        const distance = Math.hypot(e.clientX - x, e.clientY - y)
        if (distance < nearest) {
          target = i
          nearest = distance
        }
      })
    }
    area.onpointerdown = (e) => {
      if (!water) return
      area.setPointerCapture(e.pointerId)
      effect(id, 'water')
      held = true
      point(e)
    }
    area.onpointermove = (e) => {
      if (held) point(e)
    }
    area.onlostpointercapture = () => {
      held = false
      if (clean) target = -1
    }
    let namedWater = false
    function nozzles() {
      clear()
      prompt('左右喷水，洗路浇花')
      guide(area, {
        from: () =>
          project(
            targets[
              Math.max(
                0,
                remain.findIndex((n) => n > 0),
              )
            ],
          ),
        gesture: '按住',
        voice: '按住这里喷水',
      })
      directions.forEach((name, i) =>
        button(name, () => {
          effect(id, 'water')
          const index = i
            ? remain.length - 1 - [...remain].reverse().findIndex((n) => n > 0)
            : remain.findIndex((n) => n > 0)
          target = index
        }),
      )
    }
    // The child can still steer the stream. Releasing it lets the crew
    // finish the remaining flames without another tap or a refill prompt.
    if (clean) nozzles()
    else effect(id, 'water')
    await new Promise<void>((resolve) => {
      tick = (dt) => {
        stream.visible = target >= 0 && water > 0
        if (!stream.visible) return
        if (!namedWater && water <= 80) {
          namedWater = true
          describe(say, 'Water')
        }
        source.getWorldPosition(start)
        targets[target].getWorldPosition(end)
        aim += dt * 2.6
        drops.forEach((drop, i) => {
          const u = (i / drops.length + aim) % 1
          drop.position.lerpVectors(start, end, u)
          drop.position.y += u * (1 - u) * 3
          drop.position.x += Math.sin(i * 3 + time * 14) * u * 0.19
        })
        const progress = Math.min(remain[target], dt * 0.62)
        remain[target] -= progress
        // Split the tank across the fires so steering or slow frames cannot
        // use up the last of the water before the last flame is out.
        const used = clean ? dt * 26 : (progress * 80) / targets.length
        water = Math.max(0, water - used)
        gauge.value = water
        onWet(target, 1 - remain[target])
        if (!remain[target]) {
          tone(870)
          const next = remain.findIndex((n) => n > 0)
          target = clean ? -1 : next
          if (next === -1) {
            tick = undefined
            clear()
            stream.removeFromParent()
            area.remove()
            gauge.remove()
            resolve()
            return
          }
        }
        if (clean && water === 0) {
          stream.visible = false
          held = false
          target = -1
          clear()
          delete area.dataset.demo
          prompt('水用完了，补满再来')
          button('补水', () => {
            clear()
            tween(1.25, (t) => (gauge.value = 100 * t)).then(() => {
              water = 100
              nozzles()
            })
          })
        }
      }
    })
  }
  async function fire() {
    house(-2, red)
    tone(720, 0.14)
    tone(880, 0.16, 0.2)
    const site = await choose('消防站来电话啦', ['公园', '商店', '高楼'])
    const place = ['公园', '商店', '高楼'][site]
    const cat =
      site === 0 &&
      (await choose('公园里发生了什么？', ['小树着火', '小猫被困'])) === 1
    outcome = cat ? 3 : site
    const engine = await choose('选消防车', ['红色', '橙色'])
    if (paints[0] instanceof T.MeshStandardMaterial)
      paints[0].color.setHex(engine ? 0xff801c : red)
    siren = true
    effect(id, 'work')
    await drive(place, 1.4, false, cat ? 2 : 'fire')
    siren = false
    await tween(0.6, (t) => (vehicle.position.x = spot.position.x - 2 * t))
    view.width = 17
    view.height = 3.1
    if (cat) {
      world.traffic.forEach((auto) => (auto.visible = false))
      part(spot, 'box', 0x99d976, 0, 0.04, -6, 24, 0.1, 9.5)
      tree(2, -3.65)
      const kitten = actor(2, spot, 2, 3.84, -3.65)
      const ladder = truck.model.getObjectByName('ladder')!
      const basket = group(vehicle, -1.89, 3.28, 0)
      part(basket, 'round', gold, 0, 0, 0, 1.57, 0.49, 1.33)
      const tip = group(ladder, 0, 0, 2.4)
      const point = new T.Vector3()
      function lift(t: number) {
        ladder.rotation.y = 0.55 * t
        ladder.rotation.x = -0.09 - 0.16 * t
        ladder.scale.z = 1 + t * 0.93
        basket.position.copy(vehicle.worldToLocal(tip.getWorldPosition(point)))
      }
      await rescueTarget(
        '点点树上的小猫',
        ['小猫'],
        [group(kitten, 0, 0.93, 0)],
      )
      prompt('救援篮来啦！')
      effect(id, 'machine')
      await tween(1.35, lift)
      spot.attach(basket)
      facePoint(kitten, basket.position.x, basket.position.z)
      await move(kitten, [
        basket.position.x,
        basket.position.y + 0.25,
        basket.position.z,
      ])
      basket.attach(kitten)
      vehicle.attach(basket)
      await tween(1.35, (t) => lift(1 - t))
      spot.attach(kitten)
      facePoint(kitten, -1, 3.6)
      await move(kitten, [-1, 0.22, 3.6])
      basket.removeFromParent()
      tone(820)
      await tween(1, (t) => {
        kitten.position.y = 0.22 + Math.abs(Math.sin(t * Math.PI * 2)) * 0.5
      })
      // Keep the kitten on the sidewalk as the camera follows the truck away.
      scene.attach(kitten)
      await tween(
        0.6,
        (t) => (vehicle.position.x = spot.position.x - 2 + 2 * t),
      )
      await drive('消防站')
      kitten.removeFromParent()
      house(-1, red)
      return
    }
    const hydrant = group(spot, -3, 0.2, 3)
    part(hydrant, 'wheel', red, 0, 0.63, 0, 0.65, 1.25, 0.65)
    part(hydrant, 'ball', red, 0, 1.3, 0, 0.88, 0.62, 0.88)
    part(hydrant, 'round', gold, 0, 0.85, 0, 1.2, 0.36, 0.38)
    world.traffic.forEach((auto) => (auto.visible = false))
    if (site === 0) {
      part(spot, 'box', 0x99d976, 0, 0.04, -6, 24, 0.1, 9.5)
      tree(2, -5.2)
    } else {
      const building = house(2, site === 1 ? gold : blue)
      building.position.z = -5.5
      if (site === 2) building.scale.y = 1.55
    }
    const flames = [0.45, 2, 3.55].map((x, i) => {
      const flame = group(
        spot,
        x,
        (site === 2 ? 4 : site === 1 ? 2 : 1) + random(3) * 0.26,
        -2.5,
      )
      for (const side of [-1, 0, 1]) {
        part(
          flame,
          'ball',
          side ? 0xff6428 : gold,
          side * 0.29,
          0,
          side ? 0 : 0.34,
          0.84,
          side ? 1.43 : 1,
          0.8,
        )
        part(
          flame,
          'roof',
          side ? 0xff6428 : gold,
          side * 0.29,
          0.71,
          side ? 0 : 0.34,
          0.78,
          1.24,
          0.78,
        )
      }
      part(flame, 'ball', 0xc6c9cc, i * 0.1, 1.53, 0, 0.62, 0.58, 0.62)
      return flame
    })
    const firstFlame = await rescueTarget(
      '点点火苗，喷水灭火',
      ['左边的火苗', '中间的火苗', '右边的火苗'],
      flames.map((flame) => group(flame, 0, 0.55, 0)),
    )
    prompt('接好水管，开始喷水！')
    effect(id, 'machine')
    const connector = part(spot, 'round', blue, -3, 1, 2.92, 0.54, 0.36, 0.5)
    await move(connector, [-2, 1.24, 1.37], 0.55)
    bar(spot, ice, [-3, 1, 3], [-2, 1.24, 1.37], 0.24)
    const ladder = truck.model.getObjectByName('ladder')!
    const nozzle = group(ladder, 0, 0, 2.42)
    part(nozzle, 'round', red, 0, 0, 0, 0.52, 0.38, 0.58)
    await tween(1.15, (t) => {
      ladder.rotation.x = -0.09 - t * 0.52
      ladder.scale.z = 1 + 0.61 * t
      ladder.rotation.y = 0.55 * t
    })
    label.textContent = ''
    await spray(
      nozzle,
      flames,
      (i, t) => flames[i].scale.setScalar(1 - t),
      firstFlame,
    )
    await tween(1, (t) => {
      ladder.rotation.y = 0.55 * (1 - t)
      ladder.rotation.x = -0.61 + t * 0.52
      ladder.scale.z = 1.61 - 0.61 * t
    })
    nozzle.removeFromParent()
    prompt('火灭啦，装满水再回去！')
    effect(id, 'water')
    const refill = part(
      vehicle,
      'round',
      ice,
      -1.22,
      1.38,
      1.42,
      0.25,
      0.2,
      0.12,
    )
    await tween(1.2, (t) => (refill.scale.y = 0.2 + t * 1.15))
    await tween(0.6, (t) => (vehicle.position.x = spot.position.x - 2 + 2 * t))
    await drive('消防站')
    house(-1, red)
  }
  async function sprinkle() {
    const tank = part(vehicle, 'round', ice, -1, 2.5, 0, 1.25, 0.75, 2.4)
    await action('加水', '在水站装满水')
    await tween(1.3, (t) => (tank.scale.y = t * 0.86))
    await drive('花园路', 1)
    await action('打开水泵')
    effect(id, 'water')
    const flowers: T.Group[] = []
    const dirt = [-3, -1, 1, 3].map((x, i) => {
      const plant = group(spot, x, 0.2, 3.6)
      flowers.push(plant)
      part(plant, 'wheel', green, 0, 0.45, 0, 0.12, 0.9, 0.12)
      for (let j = 0; j < 6; j++)
        part(
          plant,
          'ball',
          i % 2 ? 0xff6784 : gold,
          0.33 * Math.cos((j * Math.PI) / 3),
          1 + 0.33 * Math.sin((j * Math.PI) / 3),
          0,
          0.42,
          0.43,
          0.23,
        )
      part(plant, 'ball', white, 0, 1, 0.13, 0.35, 0.35, 0.23)
      plant.scale.setScalar(0.22)
      return part(spot, 'ball', 0x99623a, x, -0.13, 1.46, 1.84, 0.15, 1.27)
    })
    const washed = dirt.map(() => 0)
    await tween(1, (t) => {
      vehicle.position.x = spot.position.x - 2 * t
      view.offset = 1 + 2 * t
    })
    await spray(group(vehicle, 0, 2, 1.45), dirt, (i, t) => {
      washed[i] = t
      const offset = washed.reduce((sum, value) => sum + value, 0) - 2
      vehicle.position.x = spot.position.x + offset
      view.offset = 1 - offset
      dirt[i].scale.x = 1.84 * (1 - t)
      flowers[i].scale.setScalar(0.22 + t)
    })
  }
  async function garbage() {
    await drive('垃圾收集点', 0)
    const load = group(vehicle, -1, 2.65, 0)
    const bins = [green, blue, gold].map((color, i) => {
      const bin = group(spot, i * 3 - 4, 0.2, 3.42)
      part(bin, 'round', color, 0, 0.83, 0, 1.5, 1.6, 1.2)
      part(bin, 'round', ink, 0, 1.59, 0, 1.62, 0.15, 1.26)
      for (const x of [-0.54, 0.54])
        part(bin, 'ball', ink, x, 0.1, 0.39, 0.32, 0.32, 0.32)
      const waste = group(bin, 0, 1.77, 0)
      for (let i = 0; i < 6; i++)
        part(
          waste,
          'round',
          i % 2 ? gold : blue,
          ((i % 3) - 1) * 0.44,
          0,
          Math.floor(i / 3) * 0.46 - 0.23,
          0.44,
          0.48,
          0.42,
        )
      return {
        bin,
        waste,
        target: group(bin, 0, 1, 0),
        name: ['绿色', '蓝色', '黄色'][i] + '垃圾桶',
      }
    })
    // Keep the curb still while the truck lines up with the selected bin.
    async function alignTruck(offset: number) {
      const from = vehicle.position.x - spot.position.x
      if (Math.abs(from - offset) < 0.01) return
      await tween(Math.abs(from - offset) * 0.18, (t) => {
        const x = from + (offset - from) * t
        vehicle.position.x = spot.position.x + x
        view.offset = -x
      })
    }
    let collected = 0
    while (bins.length) {
      prompt('点一点垃圾桶')
      const selected = await new Promise<number>((resolve) => {
        bins.forEach(({ target, name }, index) => {
          const hit = button(
            '',
            () => {
              clear()
              resolve(index)
            },
            target,
          )
          hit.classList.add('bin-hit')
          hit.setAttribute('aria-label', name)
          if (index === 0) guide(hit, { voice: '点一下垃圾桶，小车来帮忙' })
        })
      })
      const [{ bin, waste }] = bins.splice(selected, 1)
      label.textContent = ''
      await alignTruck(bin.position.x + 1)
      effect(id, 'machine')
      const pivot = group(vehicle, -1, 1.35, 1.27)
      const arm = part(pivot, 'round', gold, 0, 0, 0, 0.36, 0.36, 1)
      const grip = group(pivot)
      const jaws = [-1, 1].map((side) =>
        part(grip, 'round', gold, side, 0, 0, 0.16, 0.38, 1.18),
      )
      function extend(t: number) {
        const reach = 0.18 + 1.97 * t
        arm.scale.z = reach
        arm.position.z = reach / 2
        grip.position.z = reach
        jaws.forEach(
          (jaw, i) => (jaw.position.x = (i ? 1 : -1) * (1.12 - 0.31 * t)),
        )
      }
      extend(0)
      await tween(0.4, extend)
      pivot.attach(bin)
      await tween(0.55, (t) => (pivot.position.y = 1.35 + 3 * t))
      await tween(0.65, (t) => (pivot.rotation.x = -t * 2.45))
      vehicle.attach(waste)
      waste.rotation.set(0, 0, 0)
      await move(waste, [-1, 2.65, 0], 0.38)
      await tween(0.48, (t) => {
        pivot.rotation.x = -2.45 * (1 - t)
        waste.scale.y = 1 - t * 0.84
      })
      load.attach(waste)
      waste.position.y = collected++ * 0.19
      await tween(0.52, (t) => (pivot.position.y = 4.35 - 3 * t))
      spot.attach(bin)
      await tween(0.32, (t) => extend(1 - t))
      pivot.removeFromParent()
      tone(780)
    }
    await alignTruck(0)
    await drive('回收站', -1.5, true)
    const hopper = group(spot, -4, 0, 0)
    part(hopper, 'round', green, 0, 0.55, 0, 2, 1.1, 2)
    await action('卸货')
    spot.attach(load)
    await move(load, [-4, 1.25, 0], 1.4)
    await tween(0.75, (t) => {
      load.position.y = 1.25 - t
      load.scale.setScalar(1 - t)
    })
    load.removeFromParent()
  }
  async function parcel() {
    const colors = [blue, red]
    const names = ['蓝', '红']
    const boxes = colors.map((color, i) => {
      const box = group(spot, i * 3 - 1.5, 0.94, 3.35)
      part(box, 'round', color, 0, 0, 0, 1.54, 1.46, 1.33)
      part(box, 'box', white, 0, 0, 0, 0.2, 1.48, 1.37)
      return box
    })
    const first = await choose('先送哪个包裹？', ['蓝包裹', '红包裹'])
    outcome = first
    const hatch = rearDoor()
    const neighborhoods = random(2)
      ? ['彩虹小区', '海星小区']
      : ['海星小区', '彩虹小区']
    const order = [first, 1 - first]
    for (const choice of order) {
      const box = boxes[choice]
      if (choice === first) await hatch(true)
      await drag('装车', box, [choice === first ? -1.52 : 0.1, 2, 0])
      vehicle.attach(box)
    }
    await hatch(false)
    for (const [index, choice] of order.entries()) {
      const box = boxes[choice]
      // Leave both doorsteps clear of the van in the angled street view.
      await drive(neighborhoods[index], 2.6)
      view.width = 16.5
      const left = random(2)
      const homeX = (i: number) => (i === left ? 2 : 7)
      const homes = colors.map((color, i) => house(homeX(i), color))
      if (neighborhoods[index] === '海星小区') tree(9.5, -4)
      else tree(-4, -4)
      await hatch(true)
      while (
        (await choose(
          '送到' + names[choice] + '色的小屋',
          ['蓝屋', '红屋'],
          homes.map((h) => group(h, 0, 2, 1.8)),
          choice,
        )) !== choice
      )
        tone(420)
      await action('按门铃')
      tone(880, 0.2, 0.15)
      const friend = actor(random(4), spot, homeX(choice), 0.2, -3.6)
      spot.attach(box)
      facePoint(friend, box.position.x, box.position.z)
      await drag('送包裹', box, [friend.position.x + 1.35, 0.94, -3.2])
      facePoint(friend, box.position.x, box.position.z)
      await tween(0.65, (t) => {
        friend.position.y = 0.2 + Math.sin(t * Math.PI) * 0.38
        box.scale.setScalar(1 - 0.36 * t)
        box.position.x = friend.position.x + 1.35 - 0.65 * t
      })
      await hatch(false)
    }
  }
  function rearDoor() {
    const hinge = group(vehicle, -2.26, 2.96, 0)
    part(hinge, 'round', blue, 0, -0.85, 0, 0.13, 1.7, 2.28)
    part(hinge, 'round', ice, -0.1, -0.55, 0, 0.12, 0.78, 1.95)
    part(hinge, 'round', white, -0.15, -1.28, 0, 0.13, 0.12, 0.55)
    return async (open: boolean) => {
      const swing = (t: number) =>
        (hinge.rotation.z = -1.63 * (open ? t : 1 - t))
      await operate(
        open ? '打开后门' : '关好后门',
        open ? '↑' : '↓',
        group(hinge, 0, -0.8, 0),
        0.8,
        swing,
      )
    }
  }
  // Replace the display model's solid cargo box with a hollow compartment.
  // Only the rear shutter moves. The walls and roof always stay solid.
  function rescueVan(medic: boolean) {
    truck.equipment.visible = false
    const stripe = medic ? red : green
    const shell = group(vehicle)
    part(vehicle, 'round', ink, -1.32, 1.63, 0, 2.11, 0.16, 2.34)
    part(vehicle, 'round', white, -1.32, 2.5, -1.12, 2.1, 1.8, 0.15)
    part(vehicle, 'round', ice, -0.33, 2.48, 0, 0.13, 1.72, 2.25)
    part(shell, 'round', white, -1.32, 2.49, 1.13, 2.1, 1.78, 0.16)
    part(
      shell,
      'round',
      medic ? white : green,
      -1.32,
      3.37,
      0,
      2.18,
      0.18,
      2.45,
    )
    part(shell, 'round', stripe, -1.32, 1.8, 1.23, 2.1, 0.18, 0.1)
    if (medic) {
      part(shell, 'round', red, -1.32, 2.57, 1.23, 0.8, 0.27, 0.09)
      part(shell, 'round', red, -1.32, 2.57, 1.23, 0.27, 0.8, 0.1)
      part(vehicle, 'round', red, 0.55, 2.91, 0.42, 0.48, 0.25, 0.74)
      part(vehicle, 'round', blue, 0.55, 2.91, -0.42, 0.48, 0.25, 0.74)
    } else {
      part(shell, 'round', green, -1.32, 2.4, 1.23, 0.73, 0.44, 0.12)
      for (const side of [-1, 0, 1])
        part(
          shell,
          'ball',
          green,
          -1.32 + side * 0.34,
          2.95 - Math.abs(side) * 0.12,
          1.23,
          0.27,
          0.27,
          0.15,
        )
      part(vehicle, 'round', gold, 0.55, 2.92, 0, 0.52, 0.26, 0.65)
    }
    const shutter = group(vehicle, -2.42, 3.4, 0)
    part(shutter, 'round', stripe, 0, -0.9, 0, 0.14, 1.8, 2.34)
    part(shutter, 'round', ice, -0.08, -0.62, 0, 0.14, 0.8, 1.95)
    part(shutter, 'round', white, -0.11, -1.42, 0, 0.12, 0.14, 0.58)
    return (open: boolean) =>
      tween(0.62, (t) => {
        const rearOpen = open ? t : 1 - t
        shutter.scale.y = 1 - rearOpen * 0.95
      })
  }
  async function rescue() {
    const medic = key === 'medic'
    const kind = random(4)
    outcome = kind
    const name = riders[kind]
    if (!medic) {
      wanted = document.createElement('span')
      wanted.className = 'wanted-animal'
      wanted.innerHTML = passenger(['🐰', '🐻', '🐱', '🐶'][kind])
    }
    const hatch = rescueVan(medic)
    const portrait = actor(kind, spot, -3, 0.2, 2.7)
    portrait.scale.setScalar(1.28)
    tone(780, 0.2)
    tone(960, 0.22, 0.24)
    await action('接听电话', medic ? name + '需要帮助' : '帮忙找找' + name)
    siren = medic
    if (medic) effect(id, 'work')
    const location = random(3)
    await drive(['公园', '幼儿园', '小树林'][location], -1.65, true, kind)
    view.width = 10.75
    if (location === 1) house(-2, gold)
    else {
      tree(-5, -4)
      if (location === 2) {
        tree(-2, -4.4)
        tree(2, -4)
      } else {
        part(spot, 'round', gold, -1, 0.8, -4, 3, 0.23, 0.86)
        for (const x of [-2, 0])
          part(spot, 'round', ink, x, 0.4, -4, 0.24, 0.8, 0.6)
      }
    }
    siren = false
    const rider = world.person(kind)
    const friend = rider.actor
    spot.add(friend)
    friend.position.set(-3.65, 0.2, 3.55)
    const lift = group(vehicle)
    if (medic) {
      part(lift, 'round', white, 0, 0, 0, 2.08, 0.22, 1.29)
      part(lift, 'round', ice, -0.59, 0.18, 0, 0.66, 0.21, 1.2)
      for (const side of [-1, 1]) {
        part(lift, 'round', red, 0, 0, side * 0.65, 1.9, 0.11, 0.06)
        for (const x of [-0.76, 0.76])
          part(lift, 'ball', ink, x, -0.19, side * 0.46, 0.33, 0.33, 0.33)
      }
      lift.position.set(-1.34, 1.84, 0)
      await rescueTarget(
        '点点' + name + '，送它去医院',
        [name],
        [group(friend, 0, 0.93, 0)],
      )
      prompt('担架来啦！')
    } else {
      const hiding = random(3)
      const others = [0, 1, 2, 3].filter((index) => index !== kind)
      const candidates = [-5, -2, 1].map((x, i) => {
        const animal =
          i === hiding ? kind : others.splice(random(others.length), 1)[0]
        const model = i === hiding ? friend : actor(animal, spot, x, 0.2, 3.25)
        model.position.set(x, 0.2, 3.25)
        model.scale.setScalar(1.52)
        const bush = group(spot, x - 0.3, 0.2, 4.25)
        part(bush, 'ball', green, 0, 0.41, 0, 2.25, 1.16, 1.28)
        part(bush, 'ball', 0x88d953, 0.57, 0.56, 0.24, 1.32, 0.95, 1)
        return { animal, model, bush, face: group(model, 0, 1.04, 0.3) }
      })
      const hint = '找找' + name
      prompt(hint)
      await new Promise<void>((resolve) => {
        for (const { model, face, animal } of candidates) {
          const hit = button(
            '',
            () => {
              if (model === friend) {
                clear()
                resolve()
                return
              }
              if (motion) return
              say('这是' + riders[animal] + '，再找找' + name)
              tween(
                0.45,
                (t) => (model.rotation.z = 0.18 * Math.sin(t * 2 * Math.PI)),
              )
            },
            face,
          )
          hit.classList.add('animal-hit')
          hit.setAttribute('aria-label', riders[animal])
        }
      })
      wanted = undefined
      prompt('找到' + name + '啦！')
      tone(820)
      await tween(0.85, (t) => {
        for (const { model, bush } of candidates) {
          bush.scale.setScalar(1 - t)
          if (model !== friend) model.scale.setScalar(1.52 * (1 - t))
        }
        friend.position.y = 0.2 + Math.sin(t * Math.PI)
        friend.scale.setScalar(1.52 - 0.52 * t)
      })
      for (const { model, bush } of candidates) {
        bush.removeFromParent()
        if (model !== friend) model.removeFromParent()
      }
    }
    // The ramp ends on the sidewalk. A stretcher instead slides straight
    // out of the van, then lowers and rolls across the parking bay.
    const threshold: Point = [-2.35, 1.71, 0.15]
    const landing: Point = [-4.85, 0.21, 2.36]
    if (!medic) {
      const slope = new T.Vector3(...landing).sub(new T.Vector3(...threshold))
      const length = slope.length()
      lift.position.set(...threshold)
      lift.rotation.set(
        -Math.asin(slope.y / length),
        Math.atan2(slope.x, slope.z),
        0,
        'YXZ',
      )
      part(lift, 'round', gold, 0, -0.08, length / 2, 1.34, 0.16, length)
      for (let i = 1; i < 8; i++)
        part(lift, 'round', white, 0, 0, (length * i) / 8, 1.06, 0.045, 0.09)
      lift.visible = false
    }
    function deploy(t: number) {
      if (medic) {
        const slide = Math.min(1, t * 2)
        const lower = T.MathUtils.smoothstep(t, 0.44, 1)
        lift.position.set(
          -1.34 - 2.31 * slide,
          1.84 - 1.27 * lower,
          2.4 * lower,
        )
      } else {
        lift.visible = t > 0
        lift.scale.z = t
      }
    }
    function onStretcher(t: number) {
      friend.position.set(
        -3.65 + 0.62 * t,
        0.2 + 0.9 * t + 0.23 * Math.sin(Math.PI * t),
        3.55 - 1.15 * t,
      )
      friend.rotation.z = Math.PI * 0.5 * t
      friend.scale.setScalar(1 - 0.2 * t)
    }
    await hatch(true)
    await tween(medic ? 1.25 : 0.7, deploy)
    if (medic) {
      await tween(0.86, onStretcher)
      lift.attach(friend)
    } else {
      await tween(
        0.45 + Math.abs(friend.position.x - landing[0]) * 0.1,
        walkTo(rider, landing),
      )
      const climb = walkTo(rider, threshold)
      await tween(1.15, (t) => {
        climb(t)
        friend.scale.setScalar(1 - 0.23 * t)
      })
      await tween(0.43, walkTo(rider, [-1.38, 1.71, 0]))
      facePoint(friend, 0, 1.4)
      vehicle.attach(friend)
    }
    await tween(medic ? 1.25 : 0.58, (t) => deploy(1 - t))
    await hatch(false)
    await drive(medic ? '动物医院' : '小动物的家', -1.95, true)
    view.width = 10.75
    house(-3, medic ? red : gold, medic)
    const meetingZ = 3.85
    // Stand beside the landing, clear of the ramp and the stretcher.
    const helper = actor(medic ? 4 : kind, spot, -1.95, 0.2, meetingZ)
    helper.scale.setScalar(1.23)
    facePoint(helper, -4.85, 2.36)
    if (medic) {
      part(helper, 'round', white, 0, 1.64, 0, 0.99, 0.35, 0.89)
      for (const i of [0, 1])
        part(
          helper,
          'box',
          red,
          0,
          1.64,
          0.46,
          i ? 0.09 : 0.3,
          i ? 0.3 : 0.09,
          0.04,
        )
    }
    await hatch(true)
    await tween(medic ? 1.25 : 0.7, deploy)
    spot.attach(friend)
    if (medic) {
      await tween(0.86, (t) => onStretcher(1 - t))
    } else {
      await tween(0.43, walkTo(rider, threshold))
      const descend = walkTo(rider, landing)
      await tween(1.15, (t) => {
        descend(t)
        friend.scale.setScalar(0.77 + 0.23 * t)
      })
      await tween(0.72, walkTo(rider, [-3.65, 0.2, meetingZ]))
    }
    // Turn toward each other with both faces visible from the curb.
    facePoint(friend, helper.position.x, helper.position.z + 0.98)
    facePoint(helper, friend.position.x, friend.position.z + 1.05)
    await tween(medic ? 1.25 : 0.58, (t) => deploy(1 - t))
    await hatch(false)
    await tween(
      1,
      (t) =>
        (friend.position.y = 0.2 + Math.abs(Math.sin(t * Math.PI * 2)) * 0.5),
    )
  }
  async function tow() {
    await action('接到求助')
    await drive('临时停车带', -2, true)
    const broken = group(spot, -6.2, 0, 0)
    const auto = modelFor(
      random(2) ? 0 : 5,
      ['#ff9356', '#82ceff', '#e28bde'][random(3)],
    )
    broken.add(auto.model)
    auto.model.rotation.y = Math.PI / 2
    const light = part(broken, 'ball', gold, 1.74, 1, 1, 0.42, 0.42, 0.42)
    tick = () => (light.visible = Math.sin(time * 9) > 0)
    const arm = group(vehicle, -2, 1, 0)
    part(arm, 'round', gold, -0.93, 0, 0, 2, 0.22, 0.44)
    part(arm, 'round', ink, -1.94, 0, 0, 0.47, 0.22, 2.6)
    arm.rotation.z = -1
    await rescueTarget(
      '点点需要帮忙的小车',
      ['故障小车'],
      [group(broken, 0, 1.2, 0)],
    )
    prompt('拖车来帮忙啦！')
    effect(id, 'machine')
    await tween(0.85, (t) => (arm.rotation.z = -1 + t * 1.45))
    await move(broken, [-4.8, 0, 0], 0.65)
    await tween(0.85, (t) => {
      arm.rotation.z = 0.45 - 0.36 * t
      broken.rotation.z = 0.29 * t
      broken.position.y = 0.46 * t
    })
    vehicle.attach(broken)
    await drive('维修厂', -2, true)
    spot.attach(broken)
    await tween(0.85, (t) => {
      arm.rotation.z = 0.09 + 0.36 * t
      broken.rotation.z = 0.29 * (1 - t)
      broken.position.y = 0.46 * (1 - t)
    })
    // Move the car's actual near-side rear wheel so it stays on during the test drive.
    const tire = auto.model.children.find(
      (child) =>
        child.name === 'wheel' && child.position.x < 0 && child.position.z < 0,
    )!
    const socket = tire.position.clone()
    spot.attach(tire)
    const target = tire.position.toArray()
    tire.position.set(-2.5, 0.7, 4)
    prompt('换个新轮胎！')
    await move(tire, target, 0.85)
    auto.model.attach(tire)
    tire.position.copy(socket)
    tick = undefined
    light.visible = false
    tone(820)
    await tween(0.6, (t) => (arm.rotation.z = 0.45 - t * 1.45))
    await tween(1.4, (t) => {
      broken.position.x = -4.8 - 5.2 * t
      auto.roll(-5.2 * t)
      view.offset = -2 - 5.2 * t
    })
  }
  async function crossing() {
    const lesson =
      (await choose('今天玩什么？', ['指挥交通', '交通小课堂'])) === 1
    world.traffic.forEach((a) => (a.visible = false))
    outcome = Number(lesson)
    view.overhead = true
    view.width = 22
    for (let round = 0; round < (lesson ? 1 : 2); round++) {
      const origin = 22 + blockLength * round
      spot.position.set(origin, 0, 0)
      if (!round) {
        vehicle.position.set(origin - 8, 0, 1.45)
        view.offset = 8
      }
      for (const side of [-1, 1]) {
        part(spot, 'box', 0x576a83, 0, 0.26, side * 16, 6.6, 0.1, 32)
        for (let n = 0; n < 5; n++)
          part(spot, 'box', white, 0, 0.33, side * (4 + n * 2), 0.12, 0.05, 1)
        for (let i = -5; i <= 5; i++)
          part(spot, 'box', white, side * 4.35, 0.33, i, 1.53, 0.05, 0.52)
      }
      const side = random(2) ? 1 : -1
      const walker = actor(random(4), spot, 4.35, 0.33, side * 6.3)
      const companion = round
        ? actor(random(4), spot, 4.35, 0.33, side * 7.65)
        : undefined
      facePoint(walker, 4.35, 0)
      if (companion) facePoint(companion, 4.35, 0)
      const signal = group(spot, -6.55, 0.35, -4.8)
      part(signal, 'wheel', ink, 0, 1, 0, 0.22, 2, 0.22)
      part(signal, 'round', ink, 0, 2, 0, 1.75, 0.56, 3)
      const stop = part(signal, 'ball', red, 0, 2.4, -0.68, 1, 0.58, 1)
      const go = part(signal, 'ball', green, 0, 2.4, 0.68, 1, 0.58, 1)
      const crossCars = Array.from({ length: 2 + random(2) }, (_, i) => {
        const carId =
          !round && i === 0 ? (random(2) ? 1 : 2) : [5, 0, 3][random(3)]
        const auto = modelFor(carId, palette[paintIndex(carId)]).model
        spot.add(auto)
        auto.position.set(-1.4, 0.33, 6.5 + 4.5 * i)
        auto.rotation.y = Math.PI
        return auto
      })
      const emergency = group(crossCars[0], 0, 3.25, 0)
      for (const side of [-1, 1])
        part(
          emergency,
          'ball',
          side < 0 ? red : blue,
          side * 0.48,
          0,
          0,
          0.72,
          0.5,
          0.75,
        )
      tick = () => (emergency.visible = !round && Math.sin(time * 9) > 0)
      const vertical = group(spot, -4.95, 0.35, 5.95)
      part(vertical, 'round', ink, 0, 0.7, 0, 2.95, 0.55, 1.75)
      const verticalRed = part(vertical, 'ball', red, -0.69, 1.12, 0, 1, 0.6, 1)
      const verticalGreen = part(
        vertical,
        'ball',
        green,
        0.69,
        1.12,
        0,
        1,
        0.6,
        1,
      )
      const trafficLights = [group(signal, 0, 2, 0), group(vertical, 0, 1, 0)]
      const lights = crossingSignals([origin + 6.95, 0.35, 6.25], (phase) => {
        stop.visible = phase !== 'horizontal'
        go.visible = phase === 'horizontal'
        verticalRed.visible = phase !== 'vertical'
        verticalGreen.visible = phase === 'vertical'
      })
      if (round) {
        prompt('去下个路口啦！')
        const from = vehicle.position.x
        await tween(5, (t) => {
          vehicle.position.x = from + (origin - 8 - from) * t
          view.offset = -7 + 15 * t
        })
      }
      if (lesson) {
        await action('系好安全带')
        bar(vehicle, gold, [-0.85, 2.5, 1.33], [0.68, 1.35, 1.33], 0.18)
      }
      await choose('行人红灯，等一等', ['让车停下'], undefined, 0, [
        trafficLights[0],
      ])
      await lights.cross(companion ? [walker, companion] : [walker], side)
      const emergencyVertical = round === 0
      async function release(isVertical: boolean) {
        siren = !emergencyVertical && !isVertical
        if (lesson) {
          prompt(isVertical ? '让救援车先过路口吧' : '绿灯亮了，小车可以走啦')
        } else if (isVertical === emergencyVertical) {
          let cue = isVertical ? '让救援车先走' : '警车要去帮忙，让它先走吧'
          while (
            (await choose(
              cue,
              ['→ 往右开', '↑ 往上开'],
              undefined,
              Number(isVertical),
              trafficLights,
            )) !== Number(isVertical)
          ) {
            tone(420)
            cue = isVertical ? '点向上的箭头' : '点向右的箭头'
          }
        } else {
          prompt(isVertical ? '轮到小汽车啦' : '轮到警车啦')
        }
        if (isVertical) {
          lights.allow('vertical')
          if (!round) effect(8, 'work')
          await tween(3.5, (t) =>
            crossCars.forEach(
              (auto, i) => (auto.position.z = 6.5 + 4.5 * i - 31 * t),
            ),
          )
        } else {
          lights.allow('horizontal')
          if (siren) effect(8, 'work')
          await tween(3, (t) => {
            vehicle.position.x = origin - 8 + 15 * t
            view.offset = origin - vehicle.position.x
          })
          siren = false
        }
        lights.allow('none')
      }
      await release(emergencyVertical)
      await release(!emergencyVertical)
      tick = undefined
      emergency.visible = false
      if (lesson || !round) lights.remove()
      if (!lesson && !round) {
        const previous = group(scene, origin, 0, 0)
        previous.add(...spot.children.slice())
      }
    }
    if (lesson) {
      rightOfWay = 'horizontal'
      spot.clear()
      vehicle.position.z = 2
      view.overhead = false
      view.width = 15
      view.offset = 1
      await tween(2, (t) => (vehicle.position.x = 29 + 25 * t))
      await drive('公交站')
      part(spot, 'wheel', ink, -1, 1.58, 3, 0.13, 3, 0.13)
      part(spot, 'round', blue, -1, 3.15, 3, 1.65, 1.37, 0.25)
      part(spot, 'round', white, -1, 3.15, 3.16, 1.23, 0.7, 0.12)
      const child = actor(4, spot, -2, 0.2, 4)
      facePoint(child, 0, 0)
      await choose('在哪里等公交？', ['人行道', '车道'], undefined, 0).then(
        async (i) => {
          if (i) await action('人行道', '在站台里面等车')
        },
      )
      facePoint(child, 0, 3)
      await move(child, [0, 0.2, 3])
      facePoint(child, 0, 0)
      await drive('停车场')
      // A separate forecourt covers the through-road markings under the bays.
      view.width = 18
      view.offset = 0
      part(spot, 'box', 0x55748c, 0, 0.026, -3.8, 21, 0.05, 10.9)
      for (const side of [-1, 1]) {
        part(spot, 'round', 0x499963, side * 7.1, 0.34, -4, 1.2, 0.6, 6)
        part(spot, 'round', 0x86d755, side * 7.1, 0.71, -4, 1.1, 0.35, 5.9)
      }
      const bays = [-4, 0, 4].map((x) => {
        const bay = group(spot, x, 0.09, -3.72)
        for (const side of [-1, 1])
          part(bay, 'box', white, side * 1.78, 0, 0, 0.15, 0.06, 5.4)
        part(bay, 'box', white, 0, 0, -2.7, 3.6, 0.06, 0.15)
        return bay
      })
      const vacant = random(3)
      world.traffic.forEach((auto) => (auto.visible = false))
      bays.forEach((bay, i) => {
        if (i !== vacant) bay.add(modelFor(0, i ? '#ef7644' : '#3bba94').model)
      })
      while (
        (await choose(
          '找找空车位',
          ['左', '中', '右'],
          bays.map((b) => group(b, 0, 1, 0)),
          vacant,
        )) !== vacant
      )
        tone(400)
      await tween(1.8, (t) => {
        vehicle.position.z = spot.position.z + bays[vacant].position.z * t
        vehicle.position.x = spot.position.x + bays[vacant].position.x * t
        view.offset = -bays[vacant].position.x * t
        truck.model.rotation.y = (Math.PI / 2) * (1 + t)
      })
      tone(780)
    }
  }
  async function run() {
    const tasks = {
      fire,
      medic: rescue,
      lost: rescue,
      tow,
      parcel,
      garbage,
      sprinkle,
      police: crossing,
    }
    await tasks[key]()
    if (!active) return
    travel(id, false)
    clear()
    say(finishTrip(key, outcome, label))
    ;[523, 659, 784, 1047].forEach((hz, i) => tone(hz, 0.2, i * 0.13))
    button('再玩一次', replay)
  }
  void run()
  return {
    frame,
    dispose() {
      active = false
      paints.forEach((m) => m.dispose())
      world.dispose()
    },
  }
}
