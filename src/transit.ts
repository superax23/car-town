import { describe, type Speak } from './english'
import { finishTrip } from './cityResults'
import { seeVehicle } from './progress'
import { illustrate } from './actionArt'
import type { vehicleSound } from './sounds'
import { startHarbor } from './harbor'
import { icon } from './icons'
import { startJob, isJob } from './cityJobs'
import {
  cityWorld,
  blockLength,
  crossingBeforeStop,
  stopZ,
  curbZ,
  facePoint,
  nearestMarker,
  walkTo,
} from './cityWorld'
import { setHeader } from './header'
import { fleet } from './fleet'
import { travel } from './condition'
import type { createCar } from './car'
import './transit.css'

type Motion = {
  elapsed: number
  duration: number
  pose: (t: number) => void
  finish: () => void
}
type Point = [number, number, number]
function smooth(t: number) {
  return t * t * (3 - 2 * t)
}

export function setupTransit(
  car: ReturnType<typeof createCar>,
  say: Speak,
  tone: (hz: number, duration?: number, delay?: number) => void,
  effect: (id: number, action: Parameters<typeof vehicleSound>[2]) => void,
  exit: () => void,
) {
  const ui = document.createElement('section')
  ui.id = 'transit'
  ui.hidden = true
  document.querySelector('main')!.append(ui)
  let update: ((dt: number) => void) | undefined
  let dispose: (() => void) | undefined
  function close() {
    update = undefined
    dispose?.()
    dispose = undefined
    ui.hidden = true
    ui.replaceChildren()
  }
  function open(key: string) {
    close()
    if (key === 'port') {
      ui.hidden = false
      const port = startHarbor(car, ui, say, tone, effect, exit, () =>
        open(key),
      )
      update = port.frame
      dispose = port.dispose
      return
    }
    if (isJob(key)) {
      ui.hidden = false
      const job = startJob(key, car, ui, say, tone, effect, exit, () =>
        open(key),
      )
      update = job.frame
      dispose = job.dispose
      return
    }
    const taxi = key === 'taxi',
      school = key === 'school'
    const id = taxi ? 5 : school ? 14 : 6
    seeVehicle(id)
    let blueBus = false
    setHeader(
      taxi ? '出租车' : school ? '快乐上学' : '快乐公交',
      '返回上一级',
      exit,
    )
    ui.hidden = false
    const route = document.createElement('div')
    route.className = 'route-strip passenger-stops'
    const controls = document.createElement('div')
    controls.className = 'ride-actions'
    ui.append(route, controls)
    const middle = ['花园', '超市', '广场']
    const busStops = [
      '小区',
      ...middle.slice(0, 1 + Math.floor(Math.random() * 3)),
      '游乐园',
    ]
    const fares = ['游乐园', '医院', '超市']
    const destination = fares[Math.floor(Math.random() * fares.length)]
    const stops = taxi
      ? ['上客点', destination]
      : school
        ? ['小区', '花园', '幼儿园']
        : busStops
    const world = cityWorld(car, id, stops)
    dispose = world.dispose
    const pos = world.vehicle.position
    pos.z = 2
    const friends = [0, 1, 2, 3]
    function pick() {
      if (!friends.length) friends.push(0, 1, 2, 3)
      return friends.splice(Math.floor(Math.random() * friends.length), 1)[0]
    }
    const queue = stops.map((_, i) => {
      const kinds = school
        ? [[4], [5], []][i]
        : taxi
          ? i
            ? []
            : [pick()]
          : i === 0
            ? [pick(), pick()]
            : i < stops.length - 1
              ? [pick()]
              : []
      return kinds.map((kind, j) => {
        const rider = world.person(kind)
        // Preserve heading across the scene/vehicle parent change at a seat.
        rider.actor.rotation.order = 'YXZ'
        rider.actor.position.set(
          blockLength * (i + 1) + world.doorX + 1.17 + j * 1.25,
          0.21,
          6.85,
        )
        facePoint(rider.actor, blockLength * (i + 1) + world.doorX, 7.45)
        return {
          ...rider,
          slot: -1,
          leave: !school && j === 0 ? i + 1 : stops.length - 1,
        }
      })
    })
    const { part, group, vehicle, scene, trunk } = world
    const taxiBag = group(scene, blockLength - 2.5, 0.67, 7.45)
    taxiBag.visible = taxi
    part(taxiBag, 'round', 0xef7053, 0, 0, 0, 0.98, 0.86, 0.54)
    part(taxiBag, 'round', 0x754822, 0, 0.49, 0, 0.42, 0.16, 0.19)
    for (const side of [-1, 1])
      part(taxiBag, 'box', 0xffdb6c, side * 0.3, 0, 0, 0.08, 0.88, 0.56)
    const sign = group(vehicle, 2.98, 2.15, 1.65)
    part(sign, 'wheel', 0xff4942, 0, 0, 0, 1.45, 0.14, 1.45).rotation.x =
      Math.PI / 2
    part(sign, 'round', 0xffffff, 0, 0, 0.1, 0.97, 0.22, 0.15)
    sign.visible = false
    const teacher = school ? world.person(5).actor : undefined
    if (teacher) {
      const gate = group(scene, blockLength * stops.length + 2.2, 0.2, 8.95)
      for (const side of [-1, 1])
        part(gate, 'round', 0x16ad9d, side * 1.25, 1.25, 0, 0.38, 2.5, 0.46)
      part(gate, 'round', 0xffbb35, 0, 2.54, 0, 3.32, 0.46, 0.54)
      teacher.position.set(blockLength * stops.length - 0.32, 0.2, 7.65)
      teacher.scale.setScalar(1.3)
      facePoint(teacher, blockLength * stops.length + world.exitX, curbZ)
    }
    const indicator = part(
      vehicle,
      'ball',
      0xffa000,
      taxi ? 2.74 : 4.19,
      1.43,
      1.4,
      0.38,
      0.35,
      0.24,
    )
    let steering = 0
    let turning = false
    const wiper = group(vehicle, taxi ? 2.88 : 4.34, 1.82, 0.4)
    part(wiper, 'round', 0x233651, 0, 0.5, 0, 0.1, 1, 0.12)
    let wiping = 0
    async function luggage(load: boolean) {
      say(load ? '放好行李' : '取出行李')
      await play(0.48, (t) => (trunk.rotation.z = -t * 1.55))
      scene.attach(taxiBag)
      const start = taxiBag.position.clone()
      const end = start
        .clone()
        .set(
          pos.x - (load ? 2.15 : 2.5),
          load ? 1.54 : 0.67,
          load ? pos.z : 7.45,
        )
      await play(1.12, (t) => {
        taxiBag.position.lerpVectors(start, end, t)
        taxiBag.position.y += Math.sin(t * Math.PI) * 0.78
        taxiBag.position.x -= Math.sin(t * Math.PI) * 1.38
      })
      if (load) vehicle.attach(taxiBag)
      await play(0.48, (t) => (trunk.rotation.z = -1.55 * (1 - t)))
    }
    type Rider = (typeof queue)[number][number]
    const onboard: Rider[] = []
    let waving = taxi ? queue[0][0] : undefined
    let station = 0,
      time = 0,
      door = 0,
      red = false
    let motion: Motion | undefined
    let speed = 1
    let markers: { node: HTMLButtonElement; point: Point; run: () => void }[] =
      []
    const stopX = () => blockLength * (station + 1)
    function clear() {
      speed = 1
      steering = 0
      for (const m of markers) m.node.remove()
      markers = []
      controls.classList.remove('moving-controls', 'ride-prompt')
      controls.replaceChildren()
    }
    function button(label: string, run: () => void) {
      const node = document.createElement('button')
      illustrate(node, label)
      node.onclick = () => {
        if (node.isConnected) run()
      }
      controls.append(node)
      if (label === '开门') {
        const doorX = onboard.some((rider) => rider.leave === station)
          ? world.exitX
          : world.doorX
        marker(label, [pos.x + doorX, 1.85, pos.z + 1.42], run)
      }
      return node
    }
    function marker(label: string, point: Point, run: () => void) {
      const node = document.createElement('button')
      node.onclick = (event) => {
        if (!node.isConnected) return
        const index = nearestMarker(
          event,
          markers.map((m) => m.node),
        )
        markers[index].run()
      }
      node.className = 'ride-marker'
      node.classList.add(label.startsWith('座位') ? 'seat' : 'door-hit')
      node.setAttribute('aria-label', label)
      ui.append(node)
      markers.push({ node, point, run })
    }
    function prompt(message: string) {
      controls.classList.add('ride-prompt')
      controls.textContent = message
      say(message)
    }
    function animate(
      duration: number,
      pose: Motion['pose'],
      finish: () => void,
    ) {
      clear()
      motion = { duration, pose, finish, elapsed: 0 }
    }
    function play(seconds: number, pose: Motion['pose']) {
      return new Promise<void>((resolve) =>
        animate(seconds, (t) => pose(smooth(t)), resolve),
      )
    }
    async function walk(rider: Rider, path: Point[]) {
      for (const end of path) {
        const start = rider.actor.position
        const distance = Math.hypot(
          end[0] - start.x,
          end[1] - start.y,
          end[2] - start.z,
        )
        if (distance < 0.02) continue
        const stride = walkTo(rider, end)
        await play(Math.max(0.29, distance / 3.6), (t) => {
          stride(t)
          if (teacher && station === stops.length - 1)
            facePoint(teacher, rider.actor.position.x, rider.actor.position.z)
        })
      }
    }
    function chooseSeat() {
      prompt('选个空座位')
      return new Promise<number>((resolve) => {
        world.seats.forEach((x, slot) => {
          if (onboard.some((p) => p.slot === slot)) return
          // Mark an empty seat through its window, above the solid side panel.
          marker('座位' + (slot + 1), [pos.x + x, 2.65, pos.z + 1.35], () => {
            clear()
            resolve(slot)
          })
        })
      })
    }
    async function board(rider: Rider) {
      const x = pos.x + world.doorX
      if (waving) {
        waving.arms[1].rotation.z = 0
        waving = undefined
      }
      say(rider.name + '上车啦')
      await walk(rider, [
        [x, 0.21, curbZ + 0.8],
        [x, 0.65, stopZ + 1.57],
        [x, 1.11, stopZ + 0.66],
      ])
      facePoint(rider.actor, pos.x + world.doorX - 1, pos.z + 1.62)
      const slot = taxi ? 0 : await chooseSeat()
      const seatX = world.seats[slot]
      await walk(rider, [
        [pos.x + seatX, 1.11, pos.z + 0.66],
        [pos.x + seatX, 1.41, pos.z - 0.5],
      ])
      rider.slot = slot
      vehicle.attach(rider.actor)
      const startAngle = rider.actor.rotation.y
      const turn = Math.PI * 0.2 - startAngle
      await play(0.38, (t) => {
        rider.actor.rotation.y =
          startAngle + Math.atan2(Math.sin(turn), Math.cos(turn)) * t
        rider.actor.position.y = 1.41 - 0.16 * t
        rider.actor.scale.setScalar(1 - 0.19 * t)
        for (const foot of rider.feet) foot.position.z = 0.34 * t
      })
      onboard.push(rider)
      tone(720)
      if (school) {
        say('系好安全带')
        const belt = world.belt.clone()
        vehicle.add(belt)
        belt.position.set(seatX, 1.7, -0.09)
        belt.rotation.z = 0.69
        belt.visible = true
        belt.name = 'belt' + slot
        await play(0.55, (t) => (belt.scale.y = 0.79 * t))
        tone(950)
      }
    }
    async function getOff(rider: Rider, index: number) {
      say(rider.name + '下车啦')
      vehicle.getObjectByName('belt' + rider.slot)?.removeFromParent()
      await play(0.3, (t) => {
        rider.actor.position.y = 1.25 + 0.16 * t
        rider.actor.scale.setScalar(0.81 + 0.19 * t)
        for (const foot of rider.feet) foot.position.z = 0.34 * (1 - t)
      })
      scene.attach(rider.actor)
      const x = pos.x + world.exitX
      await walk(rider, [
        [pos.x + world.seats[rider.slot], 1.11, pos.z + 0.66],
        [x, 1.11, stopZ + 0.66],
        [x, 0.65, stopZ + 1.57],
        [x, 0.21, curbZ + 0.83],
      ])
      if (school) {
        if (!index) say('跟老师进校园')
        await walk(rider, [
          [pos.x + 2.2, 0.21, 8.35],
          [pos.x + 2.2, 0.21, 9.82],
          [pos.x + (index === 0 ? 0.48 : 3.89), 0.21, 9.82],
        ])
        facePoint(rider.actor, teacher!.position.x, teacher!.position.z)
      } else {
        await walk(rider, [
          [pos.x + (taxi ? -1.05 : 0.8 - index * 1.32), 0.21, 7.05],
        ])
        facePoint(
          rider.actor,
          pos.x + 1.4,
          station === stops.length - 1 ? 9 : pos.z,
        )
        if (taxi) waving = rider
      }
    }
    function chooseFare() {
      const symbols: Record<string, string> = {
        游乐园: '🎡',
        医院: '🏥',
        超市: '🛒',
      }
      const wish = '我想去' + destination
      say(wish)
      route.textContent = symbols[destination] + ' ' + wish
      const options = [
        destination,
        ...fares.filter((name) => name !== destination).slice(0, 1),
      ]
      if (Math.random() < 0.5) options.reverse()
      return new Promise<void>((resolve) => {
        for (const name of options) {
          button(symbols[name] + ' ' + name, () => {
            if (name !== destination) {
              say(wish)
              return
            }
            clear()
            tone(800)
            resolve()
          })
        }
      })
    }
    async function service() {
      // A single open-door action starts the entire stop. The same riders
      // walk from their seats to the curb before the waiting queue moves.
      if (taxi && station === 0) await luggage(true)
      const leaving = onboard.filter((rider) => rider.leave === station)
      for (const [index, rider] of leaving.entries()) {
        onboard.splice(onboard.indexOf(rider), 1)
        await getOff(rider, index)
      }
      if (taxi && station === 1) await luggage(false)
      for (const rider of queue[station]) await board(rider)
      if (taxi && station === 0) await chooseFare()
      describe(say, 'Close')
      await play(0.85, (t) => (door = 1 - t))
      if (waving) {
        waving.arms[1].rotation.z = 0
        waving = undefined
      }
      sign.visible = false
      if (++station < stops.length) return ready()
      travel(id, false)
      tone(660)
      tone(880, 0.25, 0.18)
      const task = taxi ? 'taxi' : school ? 'school' : 'bus'
      const variant = taxi ? fares.indexOf(destination) : Number(blueBus)
      say(finishTrip(task, variant, route))
      button('再玩一次', () => open(key))
    }
    function drivingControls() {
      controls.classList.add('moving-controls')
      const wheel = button('方向盘', () => {})
      wheel.setAttribute('aria-label', '方向盘')
      wheel.innerHTML = icon('drive')
      wheel.className = 'drive-wheel'
      const steer = (event: PointerEvent) => {
        const box = wheel.getBoundingClientRect()
        steering = Math.max(
          -1,
          Math.min(1, (event.clientX - box.x - box.width / 2) / 32),
        )
        wheel.firstElementChild!.setAttribute(
          'style',
          'transform:rotate(' + steering * 60 + 'deg)',
        )
      }
      wheel.onpointerdown = (e) => {
        wheel.setPointerCapture(e.pointerId)
        steer(e)
      }
      wheel.onpointermove = (e) => {
        if (wheel.hasPointerCapture(e.pointerId)) steer(e)
      }
      wheel.onlostpointercapture = () => {
        steering = 0
        wheel.firstElementChild?.removeAttribute('style')
      }
      button('雨刷', () => {
        wiping = 1.6
        effect(id, 'water')
      })
      button('按喇叭', () => effect(id, 'horn'))
      const pedal = button('加速', () => {
        speed = speed === 1 ? 1.5 : 1
        illustrate(pedal, speed === 1 ? '加速' : '慢一点')
        tone(speed === 1 ? 400 : 620)
      })
    }
    function ready() {
      clear()
      route.replaceChildren()
      const icons: Record<string, string> = {
        小区: '🏡',
        上客点: '🚏',
        医院: '🏥',
        花园: '🌷',
        超市: '🛒',
        广场: '⛲',
        幼儿园: '🏫',
        游乐园: '🎡',
      }
      stops.forEach((s, i) => {
        if (
          stops.length > 3 &&
          Math.abs(i - Math.max(1, Math.min(stops.length - 2, station))) > 1
        )
          return
        const node = document.createElement('span')
        node.textContent =
          taxi && station === 0 && i === 1
            ? '目的地？'
            : (i < station ? '✓' : icons[s]) + s
        if (i === station) node.className = 'current'
        route.append(node)
      })
      say('下一站，' + stops[station] + '。点出发')
      button('出发', () => {
        effect(id, 'start')
        if (station === 0) describe(say, fleet[id].english)
        turning = pos.z === stopZ
        const start = pos.x,
          z = pos.z
        animate(
          7,
          (t) => {
            pos.x = start + 27 * smooth(t)
            if (pos.x - start >= 9) {
              turning = false
              // Let oncoming vehicles clear the stripes before stopping both lanes.
              if (!red && world.crossingClear(stopX() - crossingBeforeStop))
                red = true
            }
            pos.z =
              z +
              (2 - z) * smooth(Math.min(1, (pos.x - start) / 9)) +
              0.28 * steering * Math.sin(t * Math.PI)
          },
          () => {
            prompt('🔴 红灯停')
            motion = {
              elapsed: 0,
              duration: 1.6,
              pose: () => {},
              finish: () => {
                red = false
                clear()
                say('绿灯亮了，继续开')
                button('🟢 继续行驶', async () => {
                  clear()
                  await world.navigate(
                    stops[station],
                    controls,
                    say,
                    tone,
                    key === 'bus' ? 'bus' : undefined,
                  )
                  pos.x = stopX()
                  pos.z = stopZ
                  sign.visible = school
                  say('到' + stops[station] + '了，车停稳了，打开车门吧')
                  button('开门', () => {
                    describe(say, 'Open')
                    animate(0.95, (t) => (door = smooth(t)), service)
                  })
                })
              },
            }
          },
        )
        drivingControls()
      })
    }
    update = (dt) => {
      if (document.hidden) return
      time += dt
      if (motion) {
        motion.elapsed += dt * speed
        const t = Math.min(1, motion.elapsed / motion.duration)
        motion.pose(t)
        if (t >= 1) {
          const finish = motion.finish
          motion = undefined
          clear()
          finish()
        }
      }
      if (waving) {
        if (station === 0)
          facePoint(waving.actor, blockLength + world.doorX, 7.45)
        waving.arms[1].rotation.z = 2.24 + Math.sin(time * 8) * 0.52
      }
      indicator.visible = turning && Math.sin(time * 13) > 0
      wiping = Math.max(0, wiping - dt)
      wiper.rotation.x = Math.sin(wiping * Math.PI * 2.5) * 0.9
      world.draw(time, red, door)
      for (const { node, point } of markers) {
        const [x, y] = world.project(...point)
        node.style.left = x + 'px'
        node.style.top = y + 'px'
      }
    }
    if (key === 'bus') {
      route.textContent = '公交总站'
      say('选一辆公交车')
      for (const [name, color] of [
        ['绿巴士', 0x24b886],
        ['蓝巴士', 0x358deb],
      ] as const) {
        button(name, () => {
          blueBus = name === '蓝巴士'
          world.paintBus(color)
          ready()
        })
      }
    } else ready()
  }
  return { open, close, frame: (dt: number) => update?.(dt) }
}
