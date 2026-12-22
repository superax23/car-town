import { describe, type Speak } from './english'
import { finishTrip } from './cityResults'
import { seeVehicle } from './progress'
import { illustrate } from './actionArt'
import type { vehicleSound } from './sounds'
import { startHarbor } from './harbor'
import { icon } from './icons'
import { startJob, isJob } from './cityJobs'
import { cityWorld, blockLength, stopZ, curbZ, facePoint } from './cityWorld'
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
    route.className = 'route-strip'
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
        rider.actor.position.set(
          blockLength * (i + 1) + world.doorX + (i > 0 ? 1.15 : 0) + j * 1.2,
          0.21,
          6.85,
        )
        facePoint(rider.actor, blockLength * (i + 1) + world.doorX, curbZ)
        return {
          ...rider,
          slot: -1,
          leave: !school && j === 0 ? i + 1 : stops.length - 1,
        }
      })
    })
    const { part, group, vehicle, scene } = world
    const taxiBag = group(scene, blockLength - 2.5, 0.67, 7.45)
    taxiBag.visible = taxi
    part(taxiBag, 'round', 0xef7053, 0, 0, 0, 0.98, 0.86, 0.54)
    part(taxiBag, 'round', 0x754822, 0, 0.49, 0, 0.42, 0.16, 0.19)
    for (const side of [-1, 1])
      part(taxiBag, 'box', 0xffdb6c, side * 0.3, 0, 0, 0.08, 0.88, 0.56)
    const trunk = group(vehicle, -2.91, 1.83, 0)
    trunk.visible = taxi
    part(trunk, 'round', 0xffae20, 0, -0.52, 0, 0.14, 1.06, 2.37)
    const sign = group(vehicle, 2.98, 2.15, 1.65)
    part(sign, 'wheel', 0xff4942, 0, 0, 0, 1.45, 0.14, 1.45).rotation.x =
      Math.PI / 2
    part(sign, 'round', 0xffffff, 0, 0, 0.1, 0.97, 0.22, 0.15)
    sign.visible = false
    const teacher = school ? world.person(5).actor : undefined
    if (teacher) {
      const gate = group(scene, blockLength * stops.length + 2.2, 0.2, 9.65)
      for (const side of [-1, 1])
        part(gate, 'round', 0x16ad9d, side * 1.25, 1.25, 0, 0.38, 2.5, 0.46)
      part(gate, 'round', 0xffbb35, 0, 2.54, 0, 3.32, 0.46, 0.54)
      teacher.position.set(blockLength * stops.length - 2.7, 0.2, 7.44)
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
    let bagLoaded = false
    function luggage() {
      clear()
      const load = !bagLoaded
      say('打开后备箱')
      button('打开后备箱', () =>
        animate(
          0.7,
          (t) => (trunk.rotation.z = -t * 1.55),
          () => {
            const text = load ? '放行李' : '取行李'
            say(text)
            button(text, () => {
              scene.attach(taxiBag)
              const start = taxiBag.position.clone()
              const end = start
                .clone()
                .set(pos.x - 2.5, load ? 1.32 : 0.67, load ? pos.z : 7.45)
              animate(
                1.4,
                (t) => {
                  taxiBag.position.lerpVectors(start, end, t)
                  taxiBag.position.y += Math.sin(t * Math.PI) * 0.94
                  taxiBag.position.x -= Math.sin(t * Math.PI)
                },
                () => {
                  bagLoaded = load
                  if (load) vehicle.attach(taxiBag)
                  animate(
                    0.7,
                    (t) => (trunk.rotation.z = -1.55 * (1 - t)),
                    service,
                  )
                },
              )
            })
          },
        ),
      )
    }
    type Rider = (typeof queue)[number][number]
    const onboard: Rider[] = []
    let waving = taxi ? queue[0][0] : undefined
    let fareChosen = false
    let station = 0,
      time = 0,
      door = 0,
      inside = false,
      red = false
    let motion: Motion | undefined
    let speed = 1
    let markers: { node: HTMLButtonElement; point: Point }[] = []
    const stopX = () => blockLength * (station + 1)
    function clear() {
      speed = 1
      steering = 0
      for (const m of markers) m.node.remove()
      markers = []
      controls.classList.remove('moving-controls')
      controls.replaceChildren()
    }
    function button(label: string, run: () => void) {
      const node = document.createElement('button')
      illustrate(node, label)
      node.onclick = () => {
        if (node.isConnected) run()
      }
      controls.append(node)
      if (label === '开门' || label === '关门') {
        marker(label, [pos.x + world.doorX, 1.85, pos.z + 1.42], run)
      }
      if (label === '打开后备箱')
        marker(label, [pos.x - 2.58, 1.65, pos.z], run)
      if (label === '系安全带') {
        const last = onboard.at(-1)!
        marker(label, [pos.x + world.seats[last.slot], 2, pos.z], run)
      }
      return node
    }
    function marker(label: string, point: Point, run: () => void) {
      const node = button('↓', run)
      node.className = 'ride-marker'
      if (label.startsWith('座位')) node.classList.add('seat')
      node.setAttribute('aria-label', label)
      ui.append(node)
      markers.push({ node, point })
    }
    function prompt(message: string) {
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
    function walk(r: Rider, path: Point[], done: () => void) {
      const start = r.actor.position.clone()
      const end = path.shift()
      if (!end) {
        done()
        return
      }
      facePoint(r.actor, end[0], end[2])
      const length = start.distanceTo(r.actor.position.clone().set(...end))
      animate(
        Math.max(0.2, length / 3.4),
        (t) => {
          r.actor.position.set(...end).lerp(start, 1 - t)
          if (teacher && station === stops.length - 1)
            facePoint(teacher, r.actor.position.x, r.actor.position.z)
          r.feet.forEach(
            (foot, i) =>
              (foot.position.z =
                (i ? 1 : -1) * 0.14 * Math.sin(t * Math.PI * 4)),
          )
        },
        () => walk(r, path, done),
      )
    }
    function aisle(): Point {
      return [pos.x + world.doorX, 1.08, stopZ + 0.66]
    }
    function step(): Point {
      return [pos.x + world.doorX, 0.7, curbZ]
    }
    function sidewalk(): Point {
      return [pos.x + world.doorX, 0.21, curbZ + 0.65]
    }
    function chooseSeat(r: Rider) {
      inside = true
      prompt('选个空座位')
      world.seats.forEach((x, slot) => {
        if (onboard.some((p) => p.slot === slot)) return
        marker('座位' + (slot + 1), [pos.x + x, 1.58, pos.z - 0.5], () => {
          walk(
            r,
            [
              [pos.x + x, 1.08, pos.z + 0.66],
              [pos.x + x, 1.41, pos.z - 0.5],
            ],
            () => {
              r.slot = slot
              world.vehicle.attach(r.actor)
              r.actor.rotation.y = Math.PI / 2
              onboard.push(r)
              tone(720)
              if (!school) return service()
              say('系好安全带')
              button('系安全带', () => {
                const belt = world.belt.clone()
                world.vehicle.add(belt)
                belt.position.set(x, 1.93, -0.04)
                belt.rotation.z = 0.69
                belt.visible = true
                belt.name = 'belt' + slot
                tone(950)
                service()
              })
            },
          )
        })
      })
    }
    let exited = 0
    function service() {
      clear()
      inside = false
      if (taxi && bagLoaded === (station === 1)) return luggage()
      const leaving = onboard.find((p) => p.leave === station)
      if (leaving) {
        const label = '请' + leaving.name + '下车'
        say(label)
        button(label, () => {
          inside = true
          const x = world.seats[leaving.slot]
          world.vehicle
            .getObjectByName('belt' + leaving.slot)
            ?.removeFromParent()
          world.vehicle.parent!.attach(leaving.actor)
          onboard.splice(onboard.indexOf(leaving), 1)
          const exitX = pos.x + world.exitX
          walk(
            leaving,
            [
              [pos.x + x, 1.08, pos.z + 0.66],
              [exitX, 1.08, stopZ + 0.66],
            ],
            () => {
              inside = false
              walk(
                leaving,
                [
                  [exitX, 0.7, curbZ],
                  [exitX, 0.21, curbZ + 0.65],
                  [pos.x - 2 + exited++ * 1.2, 0.21, 6.87],
                ],
                () => {
                  leaving.actor.scale.setScalar(1)
                  facePoint(leaving.actor, pos.x, pos.z)
                  if (taxi) waving = leaving
                  if (school) {
                    say('跟老师进校园')
                    walk(
                      leaving,
                      [
                        [pos.x + 2.25, 0.21, 8.23],
                        [pos.x + 2.25, 0.21, 10.42],
                        [pos.x + (exited === 1 ? 0.55 : 3.95), 0.21, 10.55],
                      ],
                      () => {
                        facePoint(
                          leaving.actor,
                          teacher!.position.x,
                          teacher!.position.z,
                        )
                        service()
                      },
                    )
                  } else service()
                },
              )
            },
          )
        })
        return
      }
      const next = queue[station].shift()
      if (next) {
        const label = '请' + next.name + '上车'
        say(label)
        const board = () => {
          if (waving) {
            waving.arms[1].rotation.z = 0
            waving = undefined
          }
          walk(next, [sidewalk(), step()], () => {
            next.actor.scale.setScalar(0.8)
            walk(next, [aisle()], () => chooseSeat(next))
          })
        }
        button(label, board)
        marker(
          next.name,
          next.actor.position.clone().setY(2.8).toArray(),
          board,
        )
        return
      }
      if (taxi && station === 0 && !fareChosen) {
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
        for (const name of options) {
          button(symbols[name] + ' ' + name, () => {
            if (name !== destination) {
              say(wish)
              return
            }
            fareChosen = true
            route.textContent = symbols[destination] + ' ' + destination
            tone(800)
            service()
          })
        }
        return
      }
      say('关好车门')
      button('关门', () => {
        describe(say, 'Close')
        animate(
          0.72,
          (t) => (door = 1 - t),
          () => {
            sign.visible = false
            if (++station < stops.length) return ready()
            travel(id, false)
            tone(660)
            tone(880, 0.25, 0.18)
            const task = taxi ? 'taxi' : school ? 'school' : 'bus'
            const variant = taxi ? fares.indexOf(destination) : Number(blueBus)
            say(finishTrip(task, variant, route))
            button('返回', exit)
            button('再玩一次', () => open(key))
          },
        )
      })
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
      exited = 0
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
          taxi && !fareChosen && i === 1
            ? '目的地？'
            : (i < station ? '✓' : icons[s]) + s
        if (i === station) node.className = 'current'
        route.append(node)
      })
      say('下一站，' + stops[station] + '。点出发')
      button('出发', () => {
        effect(id, 'start')
        if (station === 0) describe(say, fleet[id].english)
        red = true
        turning = pos.z === stopZ
        const start = pos.x,
          z = pos.z
        animate(
          7,
          (t) => {
            pos.x = start + 27 * smooth(t)
            if (pos.x - start >= 9) turning = false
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
                    animate(0.75, (t) => (door = t), service)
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
        facePoint(waving.actor, pos.x + world.doorX, pos.z)
        waving.arms[1].rotation.z = 2.24 + Math.sin(time * 8) * 0.52
      }
      indicator.visible = turning && Math.sin(time * 13) > 0
      wiping = Math.max(0, wiping - dt)
      wiper.rotation.x = Math.sin(wiping * Math.PI * 2.5) * 0.9
      world.draw(time, door, inside, red)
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
