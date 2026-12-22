import { buildDestination, type DestinationArt } from './destination'
import * as T from 'three'
import type { CityKit } from './cityWorld'
import './cityDirections.css'

const spacing = 32
const stopDistance = 12
const lane = 2.6
const white = 0xfff9de
const yellow = 0xffce36
// Coordinates stay the same between trips, even when a different vehicle visits.
const places: Record<string, [number, number]> = {
  小区: [1, -1],
  上客点: [1, -1],
  彩虹小区: [1, -1],
  小动物的家: [1, -1],
  幼儿园: [-1, 1],
  公交站: [-1, 1],
  停车场: [-1, 0],
  医院: [1, 0],
  动物医院: [1, 0],
  超市: [-1, -1],
  商店: [-1, -1],
  游乐园: [1, 1],
  花园: [0, 1],
  公园: [0, 1],
  花园路: [0, 1],
  高楼: [1, 1],
  消防站: [0, -1],
  广场: [0, 0],
  垃圾收集点: [-1, 1],
  回收站: [-1, -1],
  临时停车带: [1, 1],
  维修厂: [-1, 0],
}
// Screen directions are fixed. Only the vehicle changes heading.
const directions = [
  { name: '向右', arrow: '→', order: 3 },
  { name: '向下', arrow: '↓', order: 2 },
  { name: '向左', arrow: '←', order: 0 },
  { name: '向上', arrow: '↑', order: 1 },
]
function forward(angle: number) {
  return new T.Vector3(Math.cos(angle), 0, Math.sin(angle))
}

function roadPoint(center: T.Vector3, angle: number, distance: number) {
  return center
    .clone()
    .addScaledVector(forward(angle), distance)
    .addScaledVector(forward(angle + Math.PI / 2), lane)
}

export function cityDirections(kit: CityKit) {
  const { part, group, vehicle, batch } = kit
  const scene = new T.Scene()
  scene.background = new T.Color(0xabe596)
  const sun = new T.DirectionalLight(0xfff5e1, 2)
  sun.position.set(4, 11, 5)
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffe1cc, 1.9))
  const camera = new T.OrthographicCamera(-20, 20, 20, -20, 0.1, 130)
  const town = group(scene)
  const asphalt = 0x536681
  const roofs = [0xf56951, 0x2cacc1, 0x9376cd, 0xfbb039]
  part(town, 'box', 0xa5df80, 0, -0.46, 0, 190, 0.65, 190)
  // Each block has one lane in each direction. Gaps in the markings are crossings.
  for (let i = -1; i <= 1; i++) {
    const c = i * spacing
    part(town, 'box', asphalt, c, -0.1, 0, 11, 0.2, spacing * 2 + 11)
    part(town, 'box', asphalt, 0, -0.11, c, spacing * 2 + 11, 0.21, 11)
    for (const side of [-1, 1]) {
      for (let d = 10; d <= 22; d += 4) {
        part(town, 'box', white, d * side, 0.018, c, 1.9, 0.024, 0.18)
        part(town, 'box', white, c, 0.018, d * side, 0.18, 0.024, 1.9)
      }
      for (const d of [6.7, spacing - 6.7]) {
        for (let a = -4; a <= 4; a++) {
          part(town, 'box', white, d * side, 0.018, c + a, 1.55, 0.03, 0.54)
          part(town, 'box', white, c + a, 0.018, d * side, 0.54, 0.03, 1.55)
        }
      }
    }
  }
  function tree(x: number, z: number) {
    part(town, 'wheel', 0xa76b41, x, 1.15, z, 0.54, 2, 0.54)
    part(town, 'ball', 0x299b72, x, 2.55, z, 3, 3, 3)
    part(town, 'ball', 0x73cb4e, x - 0.23, 3.37, z, 2.5, 2.7, 2.5)
  }
  for (let i = -2; i < 2; i++)
    for (let j = -2; j < 2; j++) {
      const x = (i + 0.5) * spacing,
        z = (j + 0.5) * spacing
      const color = roofs[(i + 2 * j + 8) % 4]
      part(town, 'round', 0xffdeaa, x, 0.02, z, 20.9, 0.44, 20.9)
      part(town, 'round', 0x86d66a, x, 0.24, z, 17, 0.24, 17)
      for (const side of [-1, 1]) {
        tree(x + side * 7, z - 6)
        tree(x - side * 7, z + 6)
        part(town, 'round', 0xa06343, x + side * 9, 0.68, z, 0.85, 0.48, 3)
      }
      if ((i + j + 4) % 3 === 0) {
        part(town, 'wheel', white, x, 0.58, z, 10, 0.6, 10)
        part(town, 'wheel', 0x3cc9ef, x, 0.91, z, 9, 0.15, 9)
        for (let k = -2; k <= 2; k++)
          part(
            town,
            'ball',
            0x9aeaff,
            x + k,
            1,
            z,
            0.64,
            7 - Math.abs(k) * 2,
            0.64,
          )
      } else {
        part(town, 'round', white, x, 2.8, z, 10, 5.2, 9)
        part(town, 'round', color, x, 5.55, z, 11, 0.85, 10)
        part(town, 'round', 0xffecbd, x, 6, z, 8, 0.24, 7)
        for (const side of [-1, 1]) {
          part(town, 'round', color, x, 1.8, z + side * 4.5, 2.4, 3, 0.26)
          for (const offset of [-3, 0, 3]) {
            part(
              town,
              'round',
              0x56bde9,
              x + side * 5,
              3,
              z + offset,
              0.26,
              2,
              2,
            )
            if (offset)
              part(
                town,
                'round',
                0x56bde9,
                x + offset,
                3,
                z + side * 4.5,
                2,
                2,
                0.26,
              )
          }
        }
      }
    }
  // Landmarks sit beyond the kerb, leaving the whole junction clear.
  for (const [x, z] of [
    [47, 0],
    [-48, -30],
    [0, -48],
    [-47, 32],
  ]) {
    const clinic = x === 47
    const tint = clinic ? 0x42c3cb : z < 0 ? 0xed5445 : yellow
    part(town, 'round', white, x, 3, z, 12, 6, 12)
    part(town, 'round', tint, x, 6, z, 13, 0.8, 13)
    for (const i of [-1, 0, 1]) {
      part(town, 'round', 0x70c9f1, x + i * 3, 3, z + 6, 2, 3, 0.3)
      part(
        town,
        'round',
        0x70c9f1,
        x - Math.sign(x) * 6,
        3,
        z + i * 3,
        0.3,
        3,
        2,
      )
    }
    if (clinic) {
      for (const i of [0, 1])
        part(town, 'round', white, x, 6.53, z, i ? 2 : 8, 0.25, i ? 8 : 2)
    } else {
      for (let k = -2; k <= 2; k++)
        part(
          town,
          'round',
          k % 2 ? white : yellow,
          x + k * 2,
          6.6,
          z,
          2,
          0.45,
          9,
        )
    }
  }
  batch(town)
  const rig = group(scene)
  const badge = group(scene)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  part(rig, 'ball', 0x425674, 0, 0.055, 0, 5.3, 0.07, 3.48)
  const marker = group(scene)
  for (const side of [-1, 1]) {
    part(marker, 'round', yellow, side * 0.66, 0, 0, 2, 0.22, 0.55).rotation.y =
      side * 0.72
  }
  part(marker, 'round', yellow, 0, 0, -1.1, 0.59, 0.22, 2.2)
  marker.scale.setScalar(1.22)
  const compass = document.createElement('div')
  compass.className = 'route-map'
  compass.setAttribute('aria-hidden', 'true')
  compass.innerHTML =
    '<svg viewBox="0 0 100 100"><path d="M16 16H84V84H16Z M50 16V84 M16 50H84" fill="none" stroke="#fef7da" stroke-width="9" stroke-linejoin="round"/><path class="map-goal" d="M0 -13L4 -5L13 -4L7 3L8 12L0 8L-8 12L-7 3L-13 -4L-4 -5Z" fill="#ffcf28" stroke="#a5640f" stroke-width="2"/><path class="map-car" d="M12 0L-9 -9L-6 0L-9 9Z" fill="#1761b7" stroke="#fff" stroke-width="2"/></svg>'
  const goal = compass.querySelector('.map-goal')!
  const carIcon = compass.querySelector('.map-car')!
  const focus = new T.Vector3()
  const center = new T.Vector3()
  const destination = new T.Vector3()
  let angle = 0
  let moving: ((dt: number) => void) | undefined
  let lastTime = 0
  let active = false
  let distance = 0
  let gestures: AbortController | undefined
  function start(
    place: string,
    controls: HTMLElement,
    say: (s: string) => void,
    tone: (hz: number) => void,
    art?: DestinationArt,
  ) {
    return new Promise<void>((resolve) => {
      active = true
      rig.add(vehicle)
      vehicle.position.set(0, 0, 0)
      const [col, row] = places[place] ?? [1, 1]
      destination.set(spacing * col, 0, spacing * row)
      goal.setAttribute(
        'transform',
        'translate(' + (50 + col * 34) + ' ' + (50 + row * 34) + ')',
      )
      controls.parentElement!.append(compass)
      gestures = new AbortController()
      let swipe: { x: number; y: number; id: number } | undefined
      const panel = controls.parentElement!
      panel.addEventListener(
        'pointerdown',
        (event) => {
          if (
            moving ||
            !event.isPrimary ||
            (event.target as Element).closest('button')
          )
            return
          swipe = { x: event.clientX, y: event.clientY, id: event.pointerId }
        },
        { signal: gestures.signal },
      )
      panel.addEventListener(
        'pointerup',
        (event) => {
          if (!swipe || event.pointerId !== swipe.id) return
          const dx = event.clientX - swipe.x,
            dy = event.clientY - swipe.y
          swipe = undefined
          if (moving || Math.max(Math.abs(dx), Math.abs(dy)) < 32) return
          const direction =
            Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3
          const choice = controls.querySelector<HTMLButtonElement>(
            '[data-direction="' + direction + '"]',
          )
          if (choice) choice.click()
          else say('这里没有路，跟着星星走吧')
        },
        { signal: gestures.signal },
      )
      lastTime = 0
      distance = 0
      rig.rotation.y = -angle
      rig.position.copy(roadPoint(center, angle, -stopDistance))
      focus.lerpVectors(center, rig.position, 0.47)
      buildDestination(badge, kit, place, art)
      // Keep the destination picture on the sidewalk, clear of the junction.
      badge.position.set(destination.x - 7.8, 0, destination.z - 7.6)
      function arrive() {
        active = false
        marker.visible = false
        gestures?.abort()
        compass.remove()
        controls.classList.remove('directions')
        controls.replaceChildren()
        tone(880)
        resolve()
      }
      function decide() {
        if (center.distanceTo(destination) < 0.5) {
          arrive()
          return
        }
        const options = [-1, 0, 1]
          .map((step) => {
            const heading = angle + (step * Math.PI) / 2
            const direction =
              ((Math.round(heading / (Math.PI / 2)) % 4) + 4) % 4
            const next = center
              .clone()
              .addScaledVector(forward(heading), spacing)
            return { ...directions[direction], direction, step, heading, next }
          })
          .filter(
            ({ next }) =>
              Math.max(Math.abs(next.x), Math.abs(next.z)) < spacing + 0.1,
          )
        options.sort(
          (a, b) =>
            a.next.distanceTo(destination) - b.next.distanceTo(destination),
        )
        const suggested = options[0]
        marker.visible = true
        marker.position.copy(roadPoint(center, suggested.heading, 1.8))
        marker.position.y = 0.13
        marker.rotation.y = Math.PI / 2 - suggested.heading
        controls.classList.add('directions')
        say('去' + place + '，可以' + suggested.name)
        for (const option of options) {
          const node = document.createElement('button')
          node.style.order = String(option.order)
          node.dataset.direction = String(option.direction)
          node.setAttribute('aria-label', option.name)
          node.innerHTML =
            '<b aria-hidden="true">' + option.arrow + '</b>' + option.name
          if (option === suggested) node.className = 'suggested'
          node.onclick = () => {
            if (moving || !node.isConnected) return
            controls.replaceChildren()
            marker.visible = false
            tone(610)
            const path = new T.CurvePath<T.Vector3>()
            let from = rig.position.clone()
            if (option.step !== 0) {
              // Enter the intersection before turning so the inside wheels clear the kerb.
              const bend = 8
              const entry = roadPoint(center, angle, -bend)
              const exit = roadPoint(center, option.heading, bend)
              const handle = (bend - lane * option.step) * 0.552285
              path.add(new T.LineCurve3(from, entry))
              path.add(
                new T.CubicBezierCurve3(
                  entry,
                  entry.clone().addScaledVector(forward(angle), handle),
                  exit
                    .clone()
                    .addScaledVector(forward(option.heading), -handle),
                  exit,
                ),
              )
              from = exit
            }
            const stop = roadPoint(option.next, option.heading, -stopDistance)
            path.add(new T.LineCurve3(from, stop))
            const before = focus.clone()
            const after = option.next.clone().lerp(stop, 0.47)
            let elapsed = 0
            const length = path.getLength()
            const duration = length / 8
            const initial = distance
            moving = (dt) => {
              elapsed += dt
              const t = Math.min(1, elapsed / duration)
              const u = t * t * (3 - 2 * t)
              rig.position.copy(path.getPoint(u))
              focus.lerpVectors(before, after, u)
              distance = initial + length * u
              const tangent = path.getTangent(u)
              rig.rotation.y = -Math.atan2(tangent.z, tangent.x)
              if (t >= 1) {
                moving = undefined
                center.copy(option.next)
                angle = option.heading
                rig.rotation.y = -angle
                decide()
              }
            }
          }
          controls.append(node)
        }
      }
      decide()
    })
  }
  function draw(time: number, renderer: T.WebGLRenderer) {
    const dt = lastTime ? Math.min(0.25, time - lastTime) : 0
    lastTime = time
    moving?.(dt)
    const px = 50 + (rig.position.x * 34) / spacing,
      pz = 50 + (rig.position.z * 34) / spacing
    carIcon.setAttribute(
      'transform',
      'translate(' +
        px +
        ' ' +
        pz +
        ') rotate(' +
        (-rig.rotation.y * 180) / Math.PI +
        ')',
    )
    const aspect = innerWidth / innerHeight
    const width = Math.max(27, (innerHeight < 390 ? 40 : 36) * aspect)
    const height = width / aspect
    Object.assign(camera, {
      left: -width / 2,
      right: width / 2,
      top: height / 2,
      bottom: -height / 2,
    })
    camera.updateProjectionMatrix()
    // Pan gently between junctions without orbiting or zooming.
    const target = focus
    camera.position.copy(target)
    camera.position.z += 31
    camera.position.y = 50
    camera.lookAt(target)
    badge.quaternion.copy(camera.quaternion)
    badge.position.y =
      1.95 + (reduceMotion.matches ? 0 : 0.26 * Math.sin(time * 3.4))
    renderer.render(scene, camera)
  }
  return {
    scene,
    start,
    draw,
    dispose() {
      gestures?.abort()
      compass.remove()
    },
    get active() {
      return active
    },
    get distance() {
      return distance
    },
  }
}
