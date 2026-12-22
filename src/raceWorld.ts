import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { createCar } from './car'
import { palette, paintIndex } from './fleet'
import { buildTrack, type Circuit } from './raceTrack'

type Car = ReturnType<typeof createCar>
export function raceWorld(
  car: Car,
  theme: number,
  mode: number,
  id: number,
  circuit?: Circuit,
  kartColor = 0xff4134,
) {
  const scene = new T.Scene()
  const track = buildTrack(scene, theme, circuit)
  scene.environment = car.scene.environment
  scene.environmentIntensity = 0.55
  const sun = new T.DirectionalLight(0xfff3d8, 1.9)
  sun.position.set(-6, 10, 5)
  scene.add(sun, new T.HemisphereLight(0xffffff, 0xb8c8ff, 1.35))
  const camera = new T.PerspectiveCamera(52, 1, 0.15, 165)

  const { box, ball, cone } = track.shapes
  const round = new RoundedBoxGeometry(1, 1, 1, 2, 0.15)
  const disc = new T.CircleGeometry(1, 24)
  const shadowMaterial = new T.MeshBasicMaterial({
    color: 0x141233,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  })
  const paints = new Map<number, T.MeshLambertMaterial>()
  function piece(
    parent: T.Object3D,
    geo: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
  ) {
    if (!paints.has(color))
      paints.set(color, new T.MeshLambertMaterial({ color }))
    const mesh = new T.Mesh(geo, paints.get(color))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, l)
    parent.add(mesh)
    return mesh
  }
  function makeKart(color: number) {
    const model = new T.Group()
    const tires: T.Group[] = []
    const ink = 0x20233b
    piece(model, round, ink, 0, 0.45, 0, 2.3, 0.26, 3.22)
    piece(model, round, color, 0, 0.69, 1.16, 1.22, 0.6, 1.42)
    piece(model, round, color, 0, 0.44, 1.82, 2.66, 0.33, 0.36)
    piece(model, round, color, 0, 0.62, -1.66, 2.7, 0.39, 0.27)
    piece(model, round, 0xffdf67, 0, 0.64, -1.82, 1.1, 0.27, 0.06)
    piece(model, round, ink, 0, 1, -0.62, 1.24, 1.1, 0.43)
    piece(model, ball, color, 0, 1.22, -0.2, 1.2, 1.48, 1.02)
    piece(model, ball, 0xfff5d7, 0, 2.17, -0.16, 1.5, 1.46, 1.5)
    piece(model, ball, color, 0, 2.26, -0.16, 1.53, 1.36, 1.53)
    piece(model, ball, 0xfff7dc, 0, 2.29, -0.16, 0.39, 1.37, 1.54)
    piece(model, round, 0x203859, 0, 2.19, 0.37, 1.33, 0.5, 0.53)
    piece(model, round, 0x71defc, 0, 2.27, 0.64, 0.95, 0.08, 0.05)
    piece(model, round, ink, 0, 1.38, 0.76, 1.18, 0.12, 0.15)
    for (const side of [-1, 1]) {
      piece(model, round, color, side * 1.13, 0.62, 0, 0.6, 0.51, 1.26)
      piece(
        model,
        round,
        0xfff6db,
        side * 0.52,
        1.31,
        0.37,
        0.35,
        0.4,
        1.02,
      ).rotation.x = -0.22
      piece(model, ball, ink, side * 0.52, 1.39, 0.78, 0.45, 0.44, 0.46)
      piece(model, round, ink, side * 0.81, 1, -1.32, 0.13, 0.81, 0.16)
      piece(model, round, 0xff6842, side * 0.91, 0.65, -1.84, 0.38, 0.18, 0.1)
      for (const z of [-1.13, 1.13]) {
        const wheel = new T.Group()
        wheel.position.set(side * 1.15, 0.48, z)
        piece(
          wheel,
          track.shapes.post,
          ink,
          0,
          0,
          0,
          0.96,
          0.65,
          0.96,
        ).rotation.z = Math.PI / 2
        piece(
          wheel,
          track.shapes.post,
          0xffcc56,
          side * 0.33,
          0,
          0,
          0.54,
          0.08,
          0.54,
        ).rotation.z = Math.PI / 2
        piece(wheel, round, ink, side * 0.38, 0, 0, 0.04, 0.1, 0.42)
        tires.push(wheel)
        model.add(wheel)
      }
    }
    piece(model, round, color, 0, 1.35, -1.35, 2.45, 0.18, 0.46)
    piece(model, round, 0xfff5dc, 0, 1.36, -1.36, 0.53, 0.19, 0.47)
    return {
      model,
      roll(distance: number) {
        for (const tire of tires) tire.rotation.x = distance / 0.48
      },
    }
  }
  const player = circuit
    ? makeKart(kartColor)
    : car.raceModel(id, palette[paintIndex(id)])
  function shadow() {
    const object = new T.Mesh(disc, shadowMaterial)
    object.rotation.x = -Math.PI / 2
    object.scale.set(1.5, 2.2, 1)
    scene.add(object)
    return object
  }
  const kart = new T.Group()
  const shade = shadow()
  kart.add(player.model)
  scene.add(kart)
  const jets = new T.Group()
  kart.add(jets)
  for (const side of [-1, 1]) {
    piece(
      jets,
      cone,
      0xff8424,
      side * 0.55,
      0.54,
      -2.55,
      0.53,
      2,
      0.53,
    ).rotation.x = -Math.PI / 2
    piece(jets, ball, 0xffec53, side * 0.55, 0.54, -2.05, 0.64, 0.64, 1.6)
  }
  function rival(color: number, lane: number, lead: number) {
    if (circuit) {
      const opponent = makeKart(color)
      scene.add(opponent.model)
      return {
        toy: opponent.model,
        roll: opponent.roll,
        shade: shadow(),
        lane,
        lead,
        d: lead,
        x: lane,
      }
    }
    const toy = new T.Group()
    piece(toy, round, color, 0, 0.9, 0, 2.4, 1.07, 3.65)
    const cab = mode === 3 ? 0.66 : -0.15
    const length = mode === 3 ? 1.28 : 2.3
    piece(toy, round, 0x3e96bf, 0, 1.7, cab, 2, 1.1, length)
    piece(toy, round, 0xfff7de, 0, 2.25, cab, 2.05, 0.26, length + 0.07)
    if (mode === 3) {
      // A tipper, concrete mixer and crane share a short cab.
      if (lane < 0) {
        for (const side of [-1, 1])
          piece(toy, round, 0xffb532, side * 1.1, 1.86, -0.91, 0.22, 1, 1.85)
        piece(toy, round, 0xffb532, 0, 1.8, -1.78, 2.3, 0.9, 0.23)
      } else if (lane > 0) {
        piece(toy, ball, 0xfff6d5, 0, 2.07, -0.96, 2.1, 2.1, 2.45)
        piece(toy, ball, 0xff7024, 0, 2.07, -1.36, 2, 2, 1.3)
        piece(toy, round, 0x536477, 0, 2.14, -2.1, 0.76, 0.7, 0.32)
      } else {
        piece(toy, round, 0xffbb27, 0, 1.99, -1.08, 1.6, 1.44, 1.2)
        piece(toy, round, 0xffbb27, 0, 2.94, 0.18, 0.55, 0.51, 3.6).rotation.x =
          -0.33
        piece(toy, round, 0x24335c, 0, 2.34, -1.75, 0.68, 0.55, 0.28)
      }
    }
    piece(toy, round, 0x24335c, 0, 0.6, -1.87, 2, 0.22, 0.24)
    piece(toy, round, 0xffed93, 0, 0.94, -1.86, 0.6, 0.26, 0.12)
    piece(toy, round, color, 0, 2.41, cab, 0.9, 0.1, length * 0.7)
    for (const side of [-1, 1]) {
      piece(toy, round, 0xfff0bc, side * 1.18, 1.63, 0.66, 0.32, 0.28, 0.28)
      for (const z of [-1.12, 1.12])
        piece(toy, ball, 0x24335c, side * 1.11, 0.54, z, 0.61, 1.1, 1.1)
      piece(toy, round, 0xff443d, side * 0.78, 1.04, -1.85, 0.44, 0.29, 0.12)
      piece(toy, round, 0xfff3bf, side * 0.78, 1.13, 1.8, 0.42, 0.38, 0.15)
    }
    scene.add(toy)
    return {
      toy,
      roll: undefined,
      shade: shadow(),
      lane,
      lead,
      d: lead,
      x: lane,
    }
  }
  const rivals =
    mode === 0 || mode === 3
      ? [
          rival(0x41c989, -4.3, 7),
          rival(0xffbd21, 4.3, 11),
          rival(0x378cff, 0, 17),
        ]
      : []
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.48 : 0.96
    const x = Math.sin((i * Math.PI) / 5) * r,
      y = Math.cos((i * Math.PI) / 5) * r
    if (!i) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  const starShape = new T.ExtrudeGeometry(shape, {
    depth: 0.25,
    bevelThickness: 0.09,
    bevelSize: 0.09,
    bevelSegments: 2,
  })
  const hoop = new T.TorusGeometry(2.45, 0.18, 8, 36)
  const items: {
    type: 'star' | 'jump' | 'boost' | 'mud' | 'gate' | 'cones'
    d: number
    x: number
    model: T.Group
    taken: boolean
  }[] = []
  function item(
    type: 'star' | 'jump' | 'boost' | 'mud' | 'gate' | 'cones',
    d: number,
    x: number,
  ) {
    const model = new T.Group()
    track.place(model, d, x, 0.09)
    if (type === 'gate') {
      for (const side of [-1, 1]) {
        piece(model, round, 0x0cebc4, side * 2.04, 1.96, 0, 0.26, 4, 0.32)
        piece(model, round, 0xffffff, side * 2.04, 2.82, 0, 0.29, 0.52, 0.36)
      }
      piece(model, round, 0x00eaba, 0, 4, 0, 4.36, 0.54, 0.42)
      piece(model, starShape, 0xffda28, 0, 4, -0.23, 0.84, 0.84, 0.9)
      piece(model, box, 0x08dcb5, 0, 0.03, 0, 3.9, 0.08, 1)
    } else if (type === 'cones') {
      for (const offset of [-0.85, 0.85]) {
        piece(model, round, 0x32385b, offset, 0.12, 0, 1.08, 0.24, 1.08)
        piece(model, cone, 0xff502a, offset, 0.83, 0, 1, 1.58, 1)
        piece(
          model,
          track.shapes.post,
          0xfff7da,
          offset,
          0.74,
          0,
          0.6,
          0.24,
          0.6,
        )
      }
    } else if (type === 'mud') {
      piece(model, ball, 0x834428, 0, 0, 0, 4.25, 0.14, 5)
      piece(model, ball, 0xbb743b, 0.45, 0.06, 0.5, 2.7, 0.06, 3)
      piece(model, ball, 0x834428, -1.75, 0, -1.7, 1, 0.12, 1.4)
    } else if (type === 'star') {
      piece(model, starShape, 0xffcc15, 0, 0, 0, 1, 1, 1)
      piece(model, starShape, 0xfff7ae, 0, 0, -0.13, 0.72, 0.72, 0.7)
    } else if (type === 'boost') {
      piece(model, box, 0x02d9d2, 0, 0, 0, 3.8, 0.06, 5)
      for (const side of [-1, 1])
        for (const z of [-1.4, 0, 1.4])
          piece(
            model,
            box,
            0xffffac,
            side * 0.68,
            0.05,
            z,
            1.72,
            0.06,
            0.45,
          ).rotation.y = side * 0.52
    } else {
      const width = mode === 2 ? 13.5 : 4.3
      piece(model, box, 0xff8842, 0, 0.48, 0, width, 0.2, 6).rotation.x = -0.19
      for (const z of [-1.4, 0, 1.4])
        piece(
          model,
          box,
          0xffdb42,
          0,
          0.6 + 0.19 * z,
          z,
          width,
          0.08,
          0.55,
        ).rotation.x = -0.19
      const ring = piece(model, hoop, 0xffbd21, 0, 4.4, 10, 1, 1, 1)
      if (mode === 2) ring.scale.x = 2.6
    }
    scene.add(model)
    items.push({ type, d, x, model, taken: false })
  }
  if (circuit) {
    const route =
      theme === 5 ? [-1, 1, 0, -1, 1, -1, 0, 1] : [0, -1, 0, 1, 0, 1, 0, -1]
    for (let i = 0, d = 41; d < track.length - 25; i++, d += circuit.spacing) {
      const lane = route[i % route.length]
      item('gate', d, 4.3 * lane)
      item('cones', d, 4.3 * (lane === 0 ? (i % 4 ? 1 : -1) : 0))
      if (theme === 2 && i % 3 === 1) item('jump', d + 12, 4.3 * lane)
      else if (i % 3 === 0) item('boost', d + 7, 4.3 * lane)
    }
  }
  const lanes = [0, 4.3, 0, -4.3, 0, 4.3, -4.3]
  for (
    let i = 0, d = 24;
    !circuit && d < track.length - 28;
    i++, d += mode === 1 ? 12 : 21
  ) {
    if (i % 6 === 2) item('boost', d, lanes[(i + 2) % 7])
    else if (mode === 2 ? i % 3 === 1 : i % 9 === 4)
      item('jump', d, mode === 2 ? 0 : lanes[i % 7])
    else if (theme === 4 && i % 5 === 3) item('mud', d, lanes[i % 7])
    else item('star', d, lanes[i % 7])
  }
  function pose(
    node: T.Object3D,
    shadow: T.Object3D,
    d: number,
    x: number,
    y = 0,
  ) {
    track.place(node, d, x, y)
    const grade = (track.at(d + 1, x).y - track.at(d - 1, x).y) / 2
    node.rotation.order = 'YXZ'
    node.rotation.x = -grade
    shadow.position.copy(track.at(d, x, 0.09))
    shadow.rotation.order = 'YXZ'
    shadow.rotation.y = node.rotation.y
    shadow.rotation.x = -Math.PI / 2 - grade
  }
  function draw(
    d: number,
    x: number,
    turn: number,
    jump: number,
    boost: boolean,
    time: number,
  ) {
    pose(kart, shade, d, x, jump)
    kart.rotation.y -= turn * (circuit ? 0.3 : 0.16)
    kart.rotation.z = turn * 0.09
    player.roll(d)
    jets.visible = boost
    jets.scale.z = 1 + 0.1 * Math.sin(time * 31)
    for (const other of rivals) {
      other.toy.visible = other.shade.visible =
        other.d > d - 4 && other.d < d + 115
      if (other.toy.visible) {
        other.roll?.(other.d)
        const ramp = items.find(
          (item) =>
            item.type === 'jump' &&
            Math.abs(item.x - other.x) < 2.5 &&
            other.d >= item.d - 2 &&
            other.d < item.d + 18,
        )
        const t = ramp ? (other.d - ramp.d + 2) / 20 : 0
        pose(other.toy, other.shade, other.d, other.x, 12 * t * (1 - t))
      }
    }
    const aspect = innerWidth / innerHeight
    camera.aspect = aspect
    camera.fov = T.MathUtils.clamp(51 / aspect, 51, 77)
    camera.updateProjectionMatrix()
    const distance = aspect < 0.82 ? 12 : 10
    camera.position.copy(track.at(d - distance, x * 0.68, 5.1 + jump * 0.24))
    camera.lookAt(
      track.at(d + 7, x * 0.4, (aspect < 0.82 ? 0.58 : -0.92) + jump * 0.2),
    )
    for (const token of items) {
      const delta = token.d - d
      token.model.visible =
        (token.type === 'star' ? !token.taken && delta > -2 : delta > -16) &&
        delta < 104
      if (token.type === 'gate' || token.type === 'cones')
        token.model.visible = delta > -2 && delta < 104
      if (token.type === 'star' && token.model.visible) {
        token.model.position.y =
          track.at(token.d).y + 1.56 + 0.22 * Math.sin(time * 3 + token.d)
        token.model.lookAt(camera.position)
        token.model.rotateY(0.38 * Math.sin(time * 3 + token.d))
      }
    }
    car.renderer.render(scene, camera)
  }
  function dispose() {
    // The player's meshes and environment belong to the shared garage.
    if (!circuit) kart.remove(player.model)
    const geometries = new Set<T.BufferGeometry>([
      ...Object.values(track.shapes),
      round,
      disc,
      starShape,
      hoop,
    ])
    const materials = new Set<T.Material>()
    scene.traverse((node) => {
      if (node instanceof T.InstancedMesh) node.dispose()
      if (node instanceof T.Mesh) {
        geometries.add(node.geometry)
        materials.add(node.material)
      }
    })
    geometries.forEach((g) => g.dispose())
    materials.forEach((m) => m.dispose())
  }
  return {
    draw,
    dispose,
    rivals,
    items,
    length: track.length,
  }
}
