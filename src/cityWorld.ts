import { tripResult } from './cityResults'
import type { DestinationArt } from './destination'
import { cityDirections } from './cityDirections'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { palette, paintIndex } from './fleet'
import type { createCar } from './car'

// Large touch areas can overlap on small screens. Prefer the closest visible
// marker to the tap, and keep the focused button for keyboard activation.
export function nearestMarker(event: MouseEvent, buttons: HTMLButtonElement[]) {
  let selected = buttons.indexOf(event.currentTarget as HTMLButtonElement)
  if (buttons.length === 1 || event.detail === 0) return selected
  let nearest = Infinity
  buttons.forEach((button, index) => {
    const box = button.getBoundingClientRect()
    const dx = event.clientX - (box.left + box.width / 2)
    const dy = event.clientY - (box.top + box.height / 2)
    const distance = Math.hypot(dx, dy)
    if (distance < nearest) {
      nearest = distance
      selected = index
    }
  })
  return selected
}

// Faces point along local +Z. Targets use the actor parent's coordinates.
export function facePoint(actor: T.Object3D, x: number, z: number) {
  const dx = x - actor.position.x
  const dz = z - actor.position.z
  if (Math.hypot(dx, dz) > 0.001) actor.rotation.y = Math.atan2(dx, dz)
}

// Play one leg of a walk in the actor's current parent coordinates.
export function walkTo(
  rider: ReturnType<CityKit['person']>,
  destination: [number, number, number],
) {
  const { actor, feet, arms } = rider
  const start = actor.position.clone()
  const end = new T.Vector3(...destination)
  const distance = start.distanceTo(end)
  const strides = Math.max(1, Math.round(distance / 1.15))
  const from = actor.rotation.y
  const turn = Math.atan2(end.x - start.x, end.z - start.z) - from
  const angle = Math.atan2(Math.sin(turn), Math.cos(turn))
  return (t: number) => {
    const swing = Math.sin(t * strides * Math.PI * 2)
    actor.rotation.y = from + angle * T.MathUtils.smoothstep(t, 0, 0.38)
    actor.position.lerpVectors(start, end, t)
    actor.position.y += Math.abs(swing) * 0.055
    feet.forEach((foot, i) => {
      const step = i ? swing : -swing
      foot.position.z = step * 0.16
      foot.position.y = 0.14 + Math.max(0, step) * 0.1
      arms[i].rotation.x = step * 0.5
    })
  }
}

export const blockLength = 54
export const crossingBeforeStop = 21
export const stopZ = 4
export const curbZ = 5.5
export const riders = ['小兔', '小熊', '小猫', '小狗', '小朋友', '小同学']
// One draw call per static shape, including the repeated street furniture.
export function batchStatic(street: T.Group, geometries: T.BufferGeometry[]) {
  for (const kind of geometries) {
    const parts = street.children.filter(
      (o): o is T.Mesh<T.BufferGeometry, T.MeshStandardMaterial> =>
        o instanceof T.Mesh && o.geometry === kind,
    )
    if (parts.length < 2) continue
    const batch = new T.InstancedMesh(
      kind,
      new T.MeshStandardMaterial(),
      parts.length,
    )
    parts.forEach((mesh, i) => {
      mesh.updateMatrix()
      batch.setMatrixAt(i, mesh.matrix)
      batch.setColorAt(i, mesh.material.color)
      street.remove(mesh)
    })
    street.add(batch)
  }
}

export function cityWorld(
  car: ReturnType<typeof createCar>,
  id: number,
  stops: string[],
) {
  const taxi = id === 5,
    school = id === 14
  const passengerRoute = taxi || school || id === 6
  const scene = new T.Scene()
  scene.background = new T.Color(0x8cdfff)
  scene.fog = new T.Fog(0xfff3dc, 56, 94)
  const sun = new T.DirectionalLight(0xfff3dd, 2.05)
  sun.position.set(6, 12, 5)
  scene.add(sun, new T.HemisphereLight(0xfffaff, 0xffe1cc, 1.9))
  const camera = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 95)
  const geometries = {
    box: new T.BoxGeometry(),
    round: new RoundedBoxGeometry(1, 1, 1, 2, 0.16),
    ball: new T.SphereGeometry(0.5, 16, 12),
    wheel: new T.CylinderGeometry(0.5, 0.5, 1, 22),
    ring: new T.TorusGeometry(1, 0.075, 8, 40),
    roof: new T.ConeGeometry(0.72, 1, 4),
  }
  const materials = new Map<number, T.MeshStandardMaterial>()
  function group(parent: T.Object3D, x = 0, y = 0, z = 0) {
    const node = new T.Group()
    parent.add(node)
    node.position.set(x, y, z)
    return node
  }
  function part(
    parent: T.Object3D,
    kind: keyof typeof geometries,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.68 }),
      )
    const mesh = new T.Mesh(geometries[kind], materials.get(color))
    mesh.scale.set(w, h, d)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  const ink = 0x263652,
    cream = 0xfff6dc,
    glass = 0x53c8ed,
    orange = 0xffae1f,
    red = 0xff5149
  const colors = [0xff896a, 0x47bab7, 0x7399ed, 0xfbbc42, 0xb888e9]
  const street = group(scene)
  const mid = (blockLength * stops.length) / 2
  const length = mid * 2 + 120
  part(street, 'box', 0x89d885, mid, -0.35, 0, length, 0.5, 128)
  part(street, 'box', 0x576a83, mid, -0.05, 0, length, 0.1, 11)
  part(street, 'box', 0xffda94, mid, 0.08, -7.5, length, 0.22, 4)
  part(street, 'box', 0xffedbd, mid, 0.08, 8.2, length, 0.24, 5.4)
  for (let i = -12; i < length / 4 - 12; i++) {
    const x = i * 4
    part(street, 'box', cream, x, 0.015, 0, 2, 0.025, 0.13)
    part(street, 'box', i % 2 ? cream : 0xb8b7af, x, 0.12, 5.57, 4, 0.25, 0.16)
    part(street, 'box', 0xe9ca90, x, 0.201, 8.3, 0.045, 0.01, 5.2)
  }
  function tree(x: number, z: number) {
    part(street, 'wheel', 0xae683f, x, 1, z, 0.38, 2, 0.38)
    part(street, 'ball', 0x31996c, x, 2.6, z, 2.3, 2.85, 2.2)
    part(street, 'ball', 0x83d84f, x - 0.28, 3.2, z + 0.22, 1.95, 2.2, 1.9)
  }
  part(street, 'box', 0xffdc9d, mid, -0.08, 16, length, 0.08, 2.9)
  const wheels: T.Group[] = []
  function wheel(parent: T.Group, x: number, z: number) {
    const tire = group(parent, x, 0.52, z)
    part(tire, 'wheel', ink, 0, 0, 0, 1.06, 0.42, 1.06).rotation.x = Math.PI / 2
    part(tire, 'wheel', cream, 0, 0, 0.22, 0.71, 0.07, 0.71).rotation.x =
      Math.PI / 2
    part(tire, 'wheel', orange, 0, 0, 0.27, 0.45, 0.07, 0.45).rotation.x =
      Math.PI / 2
    part(tire, 'ball', cream, 0.1, 0.09, 0.32, 0.1, 0.1, 0.06)
    wheels.push(tire)
  }
  // Completed jobs change the scenery, never the next route or its controls.
  const inBloom = !!tripResult('sprinkle')
  const recycling = !!tripResult('garbage')
  const clinic = !!tripResult('medic')
  const safeCrossings = !!tripResult('police')
  const spinning: T.Group[] = []
  const lights: { stop: T.Mesh; go: T.Mesh }[] = []
  for (let i = 0; i <= stops.length; i++) {
    const origin = i * blockLength
    for (let k = -3; k <= 2; k++) {
      const x = origin + k * 9
      if (id === 8 && (k === 2 || (i > 0 && k === -3))) continue
      const color = colors[(i + k + 5) % 5]
      const height = 4 + (Math.abs(k) % 3)
      part(street, 'round', cream, x, height / 2, -13, 7.7, height, 6)
      part(street, 'round', color, x, height, -13, 8.1, 0.56, 6.4)
      for (const offset of [-2.3, 0, 2.3]) {
        part(
          street,
          'round',
          glass,
          x + offset,
          height - 1.45,
          -9.95,
          1.5,
          1.37,
          0.18,
        )
        part(
          street,
          'box',
          cream,
          x + offset,
          height - 1.45,
          -9.83,
          0.09,
          1.4,
          0.08,
        )
      }
      part(street, 'round', 0x397ca0, x, 1, -9.95, 1.5, 2, 0.2)
      for (let stripe = -3; stripe <= 3; stripe++)
        part(
          street,
          'box',
          stripe % 2 ? color : cream,
          x + stripe * 0.84,
          2.23,
          -9.52,
          0.84,
          0.38,
          1.14,
        ).rotation.x = 0.21
      if (clinic && k === -1) {
        part(street, 'round', cream, x, height + 1, -12, 2.35, 2.35, 0.48)
        part(street, 'box', red, x, height + 1, -11.7, 1.8, 0.54, 0.2)
        part(street, 'box', red, x, height + 1, -11.7, 0.54, 1.8, 0.2)
      }
      if (recycling && k === 1) {
        for (const [index, tint] of [0x23b887, 0x278bde, orange].entries()) {
          const binX = x + index * 1.05
          part(street, 'round', tint, binX, 0.83, -7, 0.88, 1.28, 0.88)
          part(street, 'round', ink, binX, 1.52, -7, 0.99, 0.17, 1)
        }
      }
      tree(x + 4, -7.6)
      // Keep the near end of the crossing visible from the curbside camera.
      if (Math.abs(k) > 1 && (passengerRoute || k !== -2)) tree(x, 9)
    }
    // Low planting keeps the doors and platform visible in portrait view.
    for (let j = 0; j < 6; j++) {
      const x = origin + j * 9 - 24
      if (id === 8 && Math.abs(x - origin - 20) < 7) continue
      for (let n = 0; n < 5; n++) {
        part(
          street,
          'ball',
          n % 2 ? 0x51b879 : 0x67c459,
          x + n * 0.87,
          0.12,
          12.8 + Math.sin(n) * 0.3,
          1.55,
          1.23,
          1.42,
        )
        if (inBloom && n % 2 === 0) {
          for (let petal = 0; petal < 5; petal++) {
            const angle = (petal * Math.PI * 2) / 5
            part(
              street,
              'ball',
              n === 2 ? 0xff6d9c : 0xffbb19,
              x + n * 0.87 + Math.cos(angle) * 0.31,
              1.02 + Math.sin(angle) * 0.31,
              12.76,
              0.47,
              0.47,
              0.24,
            )
          }
          part(street, 'ball', cream, x + n * 0.87, 1.02, 12.9, 0.38, 0.38, 0.2)
          continue
        }
        part(
          street,
          'ball',
          n % 2 ? cream : orange,
          x + n * 0.87,
          0.72,
          12.86,
          0.32,
          0.26,
          0.32,
        )
      }
      tree(x + 1, 20)
    }
    if (!i) continue
    const name = stops[i - 1]
    if (name === '超市') {
      for (let stripe = -3; stripe <= 3; stripe++)
        part(
          street,
          'round',
          stripe % 2 ? red : cream,
          origin + stripe * 0.96,
          3.14,
          -8.86,
          1,
          0.65,
          1.6,
        )
    } else if (name === '广场') {
      part(street, 'wheel', cream, origin, 0.7, -7.6, 3.6, 1, 3.6)
      part(street, 'wheel', glass, origin, 1.2, -7.6, 3.3, 0.14, 3.3)
      for (const side of [-1, 0, 1])
        part(
          street,
          'ball',
          glass,
          origin + side * 0.55,
          1.7,
          -7.6,
          0.38,
          side ? 1.8 : 3,
          0.4,
        )
    }
    // Keep the full road width at the police junctions.
    if (id !== 8)
      part(street, 'box', 0xffedbd, origin - 27, 0.08, 4.65, 30, 0.24, 1.7)
    part(street, 'box', 0xffc533, origin, 0.024, 5.26, 11, 0.03, 0.21)
    for (let j = -5; j <= 5; j++)
      part(street, 'box', cream, origin + j, 0.024, 2.45, 0.6, 0.03, 0.13)
    for (const side of [-1, 1])
      part(
        street,
        'box',
        cream,
        origin + side * 5.4,
        0.024,
        3.9,
        0.13,
        0.03,
        2.9,
      )
    if (passengerRoute) {
      const sign = group(street, origin + (taxi ? 2.7 : -4.43), 0.2, 6.45)
      sign.scale.setScalar(0.8)
      part(sign, 'wheel', ink, 0, 1.5, 0, 0.13, 3, 0.13)
      part(sign, 'round', cream, 0, 3, 0, 1.58, 1.62, 0.22)
      part(
        sign,
        'round',
        school ? orange : taxi ? ink : 0x167ab6,
        0,
        3,
        0.13,
        1.38,
        1.42,
        0.16,
      )
      part(sign, 'round', cream, 0, 3, 0.25, 0.95, 0.74, 0.12)
      part(sign, 'round', ink, 0, 3.1, 0.32, 0.75, 0.28, 0.08)
      for (const side of [-1, 1])
        part(sign, 'ball', ink, side * 0.31, 2.63, 0.3, 0.22, 0.23, 0.16)
      if (!taxi && !school) {
        part(
          street,
          'round',
          0xb16c3f,
          origin - 1.5,
          0.72,
          8.34,
          2.65,
          0.23,
          0.57,
        )
        for (const side of [-1, 1])
          part(
            street,
            'box',
            ink,
            origin - 1.5 + side,
            0.45,
            8.34,
            0.14,
            0.5,
            0.43,
          )
      }
    }
    // The police game builds its own two-way junctions and signals.
    if (id !== 8) {
      const crossing = origin - crossingBeforeStop
      for (let n = -6; n <= 4; n++)
        part(street, 'box', cream, crossing, 0.02, n * 0.85, 3, 0.025, 0.42)
      if (safeCrossings) {
        for (const side of [-1, 1]) {
          part(
            street,
            'box',
            cream,
            crossing - side * 2.25,
            0.03,
            side * 2.65,
            0.32,
            0.025,
            4.9,
          )
        }
      }
      const signal = group(street, crossing - 1, 0, -5.8)
      part(signal, 'wheel', ink, 0, 1.8, 0, 0.19, 3.6, 0.19)
      part(signal, 'round', ink, 0, 4.1, 0, 1.22, 2.1, 0.55)
      lights.push({
        stop: part(signal, 'ball', red, 0, 4.56, 0.28, 0.78, 0.78, 0.17),
        go: part(signal, 'ball', 0x55dd72, 0, 3.64, 0.28, 0.78, 0.78, 0.17),
      })
    }
    if (name === '医院') {
      for (const i of [0, 1])
        part(
          street,
          'box',
          red,
          origin,
          3.5,
          -9.3,
          i ? 0.54 : 2,
          i ? 2 : 0.54,
          0.35,
        )
    }
    if (name === '游乐园') {
      const ferris = group(scene, origin + 4, 6, -10)
      spinning.push(ferris)
      part(ferris, 'ring', red, 0, 0, 0, 4, 4, 4)
      for (let n = 0; n < 8; n++) {
        const a = (n * Math.PI) / 4
        part(ferris, 'box', cream, 0, 0, 0, 0.12, 8, 0.14).rotation.z = a
        part(
          ferris,
          'ball',
          colors[n % 5],
          Math.cos(a) * 4,
          Math.sin(a) * 4,
          0.32,
          1.25,
          1.25,
          1,
        )
      }
    } else if (name === '幼儿园') {
      part(street, 'roof', red, origin, 5.37, -13, 8.3, 2.3, 8.3).rotation.y =
        Math.PI / 4
      part(
        street,
        'wheel',
        cream,
        origin,
        4,
        -8.55,
        1.65,
        0.25,
        1.65,
      ).rotation.x = Math.PI / 2
      part(street, 'box', ink, origin, 4.25, -8.39, 0.1, 0.5, 0.1)
      part(street, 'box', ink, origin + 0.2, 4, -8.39, 0.45, 0.1, 0.1)
    }
  }
  const batch = (group: T.Group) =>
    batchStatic(group, Object.values(geometries))
  batch(street)
  const trafficSpeed = 4.7 + Math.random() * 2.4
  const trafficOffset = Math.random() * 15
  let trafficTime = 0,
    previousTime = 0
  let shoulder = 0
  const traffic = Array.from({ length: 4 }, (_, i) => {
    const auto = group(scene)
    part(auto, 'round', colors[i], 0, 0.78, 0, 3.8, 1, 1.86)
    part(auto, 'round', glass, 0.2, 1.5, 0, 2.34, 0.89, 1.65)
    part(auto, 'round', cream, 0.2, 1.98, 0, 2.4, 0.18, 1.72)
    for (const side of [-1, 1]) {
      part(auto, 'ball', cream, -1.9, 0.96, side * 0.61, 0.15, 0.34, 0.34)
      for (const z of [-0.85, 0.85])
        part(auto, 'ball', ink, side * 1.14, 0.47, z, 0.89, 0.9, 0.46)
    }
    if (i % 2) part(auto, 'round', orange, 0.2, 2.2, 0, 0.85, 0.33, 0.57)
    return auto
  })
  const vehicle = group(scene)
  const color = new T.Color(palette[paintIndex(id)]).getHex()
  const width = taxi ? 5.7 : 8.6
  const doorX = taxi ? -0.9 : 1.98
  const seats = taxi ? [-0.94] : [-3, -1.68, -0.36, 0.91]
  const panels: T.Group[] = []
  // Leave a clear sightline to the seated riders from the elevated curb view.
  const roofY = taxi ? 3.56 : 3.84
  const sillY = 1.78
  const windowTop = roofY - 0.16
  const windowHeight = windowTop - sillY
  const windowY = sillY + windowHeight / 2
  const trunk = group(vehicle, -width / 2, windowTop, 0)
  const exitX = id === 6 ? -1.96 : doorX
  if (passengerRoute) {
    part(vehicle, 'round', color, 0, 0.71, 0, width, 0.76, 2.8)
    part(vehicle, 'round', 0x415578, 0, 1, 0, width - 0.3, 0.1, 2.55)
    part(vehicle, 'round', 0xffebbe, 0, 1.075, 0.66, width - 0.64, 0.06, 1.13)
    part(vehicle, 'round', color, 0, 1.48, -1.3, width - 0.2, 1.3, 0.19)
    part(
      vehicle,
      'round',
      glass,
      0,
      windowY,
      -1.3,
      width - 0.24,
      windowHeight,
      0.14,
    )
    part(vehicle, 'round', cream, 0, roofY, 0, width + 0.08, 0.38, 2.92)
    part(vehicle, 'round', glass, 0, roofY + 0.22, 0, 2.28, 0.18, 1.6)
    if (taxi)
      part(vehicle, 'round', orange, 0, roofY + 0.46, 0, 1.25, 0.52, 0.56)
    for (const side of [-1, 1]) {
      const end = side * (width / 2 - 0.14)
      if (taxi && side < 0) {
        part(trunk, 'round', color, 0, -windowHeight - 0.47, 0, 0.18, 0.94, 2.7)
        part(
          trunk,
          'round',
          glass,
          0,
          -windowHeight / 2,
          0,
          0.17,
          windowHeight,
          2.6,
        )
      } else {
        part(vehicle, 'round', color, end, 1.31, 0, 0.31, 1.35, 2.7)
        part(vehicle, 'round', glass, end, windowY, 0, 0.3, windowHeight, 2.64)
      }
      part(
        vehicle,
        'round',
        cream,
        (side * width) / 2,
        0.59,
        0,
        0.28,
        0.31,
        2.83,
      )
      for (const z of [-1.34, 1.34]) {
        // Keep the tire clear of the step, even at the taxi's rear door.
        wheel(vehicle, side * (taxi ? 2.2 : 3.24), z)
        part(
          vehicle,
          'ball',
          side > 0 ? orange : red,
          end + side * 0.18,
          1.19,
          z,
          0.16,
          0.35,
          0.38,
        )
      }
      for (const center of id === 6 ? [doorX, exitX] : [doorX]) {
        const panel = group(vehicle)
        panels.push(panel)
        panel.userData.center = center
        panel.userData.side = side
        part(panel, 'round', color, 0, 1.29, 1.52, 0.71, 0.98, 0.13)
        // Use an open window frame so a closed door doesn't hide the passenger.
        for (const edge of [-0.32, 0.32])
          part(
            panel,
            'box',
            color,
            edge,
            windowY,
            1.52,
            0.07,
            windowHeight,
            0.13,
          )
        part(panel, 'box', orange, -side * 0.23, 1.47, 1.62, 0.06, 0.45, 0.08)
      }
    }
    const edges = [-width / 2 + 0.14, exitX - 0.74]
    if (id === 6) edges.push(exitX + 0.74, doorX - 0.74)
    edges.push(doorX + 0.74, width / 2 - 0.14)
    for (let i = 0; i < edges.length; i += 2) {
      const x = (edges[i] + edges[i + 1]) / 2
      const span = edges[i + 1] - edges[i]
      part(vehicle, 'round', color, x, 1.29, 1.32, span, 0.97, 0.18)
      part(
        vehicle,
        'box',
        school ? ink : cream,
        x,
        1.49,
        1.435,
        span,
        0.17,
        0.06,
      )
    }
    for (const center of new Set([doorX, exitX])) {
      part(vehicle, 'round', orange, center, 0.57, 1.54, 1.46, 0.16, 0.62)
      part(vehicle, 'round', orange, center, 1.11, 1.32, 1.44, 0.08, 0.17)
    }
    for (const x of [...seats, width / 2 - 0.7]) {
      part(vehicle, 'round', 0x247498, x, 1.24, -0.5, 0.96, 0.33, 0.95)
      part(vehicle, 'round', 0x329cc1, x - 0.48, 1.65, -0.5, 0.18, 1.09, 0.95)
      if (Math.abs(x - 0.58 - exitX) > 0.7)
        part(
          vehicle,
          'box',
          color,
          x - 0.58,
          windowY,
          1.29,
          0.13,
          windowHeight,
          0.16,
        )
    }
  }
  function person(kind: number, headOnly = false) {
    const actor = group(scene)
    const fur = [0xfff7e3, 0xce8553, 0xffac4d, 0xf5d1a1, 0xffca95, 0xffca95][
      kind
    ]
    if (!headOnly)
      part(actor, 'round', colors[kind % 5], 0, 0.53, 0, 0.61, 0.58, 0.48)
    part(actor, 'ball', fur, 0, 1.13, 0, 1.04, 0.96, 0.88)
    const feet: T.Mesh[] = []
    const arms: T.Group[] = []
    for (const side of [-1, 1]) {
      const x = side * 0.31
      if (!headOnly)
        feet.push(
          part(actor, 'round', ink, side * 0.17, 0.14, 0, 0.26, 0.28, 0.34),
        )
      part(actor, 'ball', ink, side * 0.19, 1.15, 0.413, 0.097, 0.139, 0.074)
      part(actor, 'ball', 0xff8378, x, 1.02, 0.349, 0.12, 0.066, 0.064)
      if (!headOnly) {
        const shoulder = group(actor, side * 0.32, 0.73, 0)
        arms.push(shoulder)
        part(shoulder, 'ball', fur, side * 0.05, -0.22, 0, 0.18, 0.51, 0.23)
      }
      if (kind < 4)
        part(
          actor,
          kind === 2 ? 'roof' : 'ball',
          kind === 3 ? 0x92573a : fur,
          x,
          kind === 3 ? 1.23 : 1.52,
          0,
          0.36,
          kind === 0 ? 0.83 : kind === 3 ? 0.61 : 0.38,
          0.31,
        )
      if (kind === 0)
        part(actor, 'ball', 0xffb9b9, x, 1.65, 0.13, 0.14, 0.49, 0.09)
      if (kind === 5)
        part(actor, 'ball', 0x694233, x * 1.55, 1.25, 0, 0.32, 0.44, 0.34)
    }
    if (kind >= 4)
      part(actor, 'ball', 0x694233, 0, 1.42, -0.03, 1.09, 0.55, 0.91)
    part(actor, 'ball', ink, 0, 1.01, 0.44, 0.105, 0.07, 0.067)
    return { actor, feet, arms, name: riders[kind] }
  }
  if (passengerRoute) {
    const driver = person(1)
    vehicle.add(driver.actor)
    driver.actor.position.set(width / 2 - 0.65, 1.37, -0.5)
    driver.actor.rotation.y = Math.PI / 2
    driver.actor.scale.setScalar(0.83)
  }
  const belt = part(vehicle, 'box', orange, 0, 1.88, 0, 0.11, 0.79, 0.08)
  belt.visible = false
  const view = {
    offset: 1,
    height: 1.35,
    width: 14,
    overhead: false,
    reverse: false,
    yielding: false,
  }
  function crossingClear(crossing: number) {
    // Keep the whole car behind the stop line, even its front bumper.
    return traffic.every((auto) => Math.abs(auto.position.x - crossing) >= 4.2)
  }
  const pointer = new T.Vector3()
  function project(x: number, y: number, z: number): [number, number] {
    pointer.set(x, y, z).project(camera)
    return [
      ((pointer.x + 1) * innerWidth) / 2,
      ((1 - pointer.y) * innerHeight) / 2,
    ]
  }
  let map: ReturnType<typeof cityDirections> | undefined
  async function navigate(
    place: string,
    controls: HTMLElement,
    say: (message: string) => void,
    tone: (hz: number) => void,
    art?: DestinationArt,
  ) {
    map ??= cityDirections({ part, group, vehicle, batch, person })
    const parked = vehicle.position.clone()
    await map.start(place, controls, say, tone, art)
    vehicle.position.copy(parked)
    scene.add(vehicle)
  }
  function draw(time: number, redLight: boolean, door = 0) {
    if (map?.active) {
      const roll = -map.distance / 0.52
      wheels.forEach((wheel) => (wheel.rotation.z = roll))
      map.draw(time, car.renderer)
      return
    }
    const x = vehicle.position.x
    panels.forEach(
      (panel) =>
        (panel.position.x =
          panel.userData.center + panel.userData.side * (0.37 + door * 0.76)),
    )
    wheels.forEach((wheel) => (wheel.rotation.z = -x / 0.52))
    lights.forEach(({ stop, go }) => {
      stop.visible = redLight
      go.visible = !redLight
    })
    const dt = Math.min(0.25, time - previousTime)
    previousTime = time
    shoulder += ((view.yielding ? 1 : 0) - shoulder) * (1 - Math.exp(-dt * 3))
    if (!redLight) trafficTime += dt * trafficSpeed * (1 - 0.78 * shoulder)
    traffic.forEach((auto, i) => {
      const distance = trafficTime + x + i * 17 + trafficOffset
      auto.position.set(x + 32 - (distance % 68), 0, -2.25 - shoulder * 1.5)
    })
    spinning.forEach((wheel) => (wheel.rotation.z = time * 0.25))
    const aspect = innerWidth / innerHeight
    // One continuous curbside view from the moment the vehicle parks until
    // everyone has boarded, including a stop with several passengers.
    const parked = passengerRoute
      ? T.MathUtils.smoothstep(vehicle.position.z, 2.4, stopZ)
      : 0
    const stationWidth = Math.max(
      taxi ? 9.2 : 10.7,
      (school ? 11.2 : 9.8) * aspect,
    )
    const w = passengerRoute
      ? T.MathUtils.lerp(Math.max(13, 12.5 * aspect), stationWidth, parked)
      : Math.max(view.width, aspect * view.width * 0.96)
    const height = w / aspect
    Object.assign(camera, {
      left: -w / 2,
      right: w / 2,
      top: height / 2,
      bottom: -height / 2,
    })
    camera.updateProjectionMatrix()
    const target = new T.Vector3(
      x + 1 - parked,
      0.95 + parked * 1.05,
      vehicle.position.z + parked * (school ? 1.6 : 1.08),
    )
    if (!passengerRoute)
      target.set(x + view.offset, view.height, vehicle.position.z)
    camera.position
      .copy(target)
      .add(
        view.overhead
          ? new T.Vector3(0, 40, 13)
          : new T.Vector3(
              view.reverse ? -11 : 12 - 9 * parked,
              16 - 2 * parked,
              36,
            ),
      )
    camera.lookAt(target)
    car.renderer.render(scene, camera)
  }
  function dispose() {
    map?.dispose()
    function releaseBatches(node: T.Object3D) {
      if (node instanceof T.InstancedMesh) {
        node.dispose()
        node.material.dispose()
      }
    }
    scene.traverse(releaseBatches)
    map?.scene.traverse(releaseBatches)
    materials.forEach((m) => m.dispose())
    Object.values(geometries).forEach((g) => g.dispose())
  }
  function paintBus(tint: number) {
    materials.get(color)?.color.setHex(tint)
  }
  return {
    exitX,
    navigate,
    get drivingDistance() {
      return map?.active ? map.distance : vehicle.position.x
    },
    paintBus,
    scene,
    view,
    group,
    part,
    traffic,
    crossingClear,
    vehicle,
    trunk,
    seats,
    doorX,
    person,
    project,
    draw,
    dispose,
    belt,
  }
}

export type CityKit = Pick<
  ReturnType<typeof cityWorld>,
  'part' | 'group' | 'vehicle' | 'person'
> & { batch: (street: T.Group) => void }
