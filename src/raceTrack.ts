import * as T from 'three'

export const tracks = [
  {
    name: '彩虹乐园',
    icon: '🌈',
    sky: 0x66ceff,
    grass: 0x85d959,
    edge: 0xff557c,
    road: 0x6578a3,
  },
  {
    name: '森林探险',
    icon: '🌲',
    sky: 0x86d8ff,
    grass: 0x5bbd75,
    edge: 0xffaf23,
    road: 0x596780,
  },
  {
    name: '海滨公路',
    icon: '⛵',
    sky: 0x59c7ff,
    grass: 0xffdc90,
    edge: 0x31bbe7,
    road: 0x647895,
  },
  {
    name: '冰雪世界',
    icon: '⛄',
    sky: 0xa6d6ff,
    grass: 0xf2fbff,
    edge: 0x9877ff,
    road: 0x7694b4,
  },
  {
    name: '工程赛道',
    icon: '🚧',
    sky: 0x81d5ff,
    grass: 0xf3b768,
    edge: 0xff9138,
    road: 0x826a64,
  },
  {
    name: '星空城市',
    icon: '🌙',
    sky: 0x22245c,
    grass: 0x474575,
    edge: 0xfb56bf,
    road: 0x373260,
  },
]
export const kartTracks = [
  {
    name: '松林绕桩',
    icon: '🌲',
    theme: 1,
    spacing: 62,
    bends: 5,
    rise: 3,
    seconds: 64,
  },
  {
    name: '海湾飞桥',
    icon: '🌊',
    theme: 2,
    spacing: 51,
    bends: 6,
    rise: 6,
    seconds: 59,
  },
  {
    name: '霓虹连弯',
    icon: '🌙',
    theme: 5,
    spacing: 41,
    bends: 7,
    rise: 4,
    seconds: 55,
  },
]
export type Circuit = (typeof kartTracks)[number]
const rainbow = [0xff526d, 0xff923c, 0xffdf42, 0x52d782, 0x38cbff, 0x9d6aff]
const white = 0xfffbee
export function buildTrack(scene: T.Scene, theme: number, circuit?: Circuit) {
  const style = tracks[theme]
  const night = theme === 5
  scene.background = new T.Color(style.sky)
  scene.fog = new T.Fog(night ? 0x544693 : 0xc1edff, 52, 146)
  const points = Array.from({ length: 96 }, (_, i) => {
    const a = (i * Math.PI) / 48
    if (circuit) {
      const radius =
        150 + Math.sin(a * circuit.bends) * 15 + Math.cos(2 * a) * 14
      return new T.Vector3(
        Math.cos(a) * radius,
        Math.sin(a * 4) * circuit.rise,
        -Math.sin(a) * radius,
      )
    }
    const radius =
      143 + Math.sin(a * (3 + (theme % 3))) * 12 + Math.cos(2 * a + theme) * 17
    return new T.Vector3(
      Math.cos(a) * radius,
      Math.sin(a * 4) * 2.5,
      -Math.sin(a) * radius,
    )
  })
  const path = new T.CatmullRomCurve3(points, true)
  path.arcLengthDivisions = 1500
  const length = path.getLength()
  function at(distance: number, x = 0, y = 0) {
    const t = T.MathUtils.euclideanModulo(distance, length) / length
    const p = path.getPointAt(t)
    const dir = path.getTangentAt(t)
    p.x -= dir.z * x
    p.z += dir.x * x
    p.y += y
    return p
  }
  function place(object: T.Object3D, d: number, x = 0, y = 0) {
    object.position.copy(at(d, x, y))
    const ahead = at(d + 0.6, x)
    object.rotation.y = Math.atan2(
      ahead.x - object.position.x,
      ahead.z - object.position.z,
    )
    return object
  }
  // Batch repeated roadside pieces by geometry, with a color per instance.
  const shapes = {
    box: new T.BoxGeometry(),
    ball: new T.IcosahedronGeometry(0.5, 1),
    cone: new T.ConeGeometry(0.5, 1, 9),
    post: new T.CylinderGeometry(0.5, 0.5, 1, 10),
    arch: new T.TorusGeometry(8, 0.45, 8, 36, Math.PI),
  }
  type Shape = keyof typeof shapes
  const batches = new Map<Shape, { matrix: T.Matrix4; color: number }[]>()
  const part = new T.Object3D()
  function add(
    shape: Shape,
    color: number,
    d: number,
    x: number,
    y: number,
    w: number,
    h: number,
    l: number,
    tilt = 0,
  ) {
    place(part, d, x, y)
    part.scale.set(w, h, l)
    part.rotation.z = tilt
    part.updateMatrix()
    if (!batches.has(shape)) batches.set(shape, [])
    batches.get(shape)!.push({ matrix: part.matrix.clone(), color })
  }
  const segments = Math.ceil(length / 2)
  const vertices: number[] = [],
    colors: number[] = []
  function ribbon(
    left: number,
    right: number,
    height: number,
    color: number,
    i: number,
  ) {
    const d = (i * length) / segments,
      end = ((i + 1) * length) / segments
    const a = at(d, left, height),
      b = at(d, right, height),
      c = at(end, left, height),
      e = at(end, right, height)
    const rgb = new T.Color(color)
    for (const p of [a, b, c, c, b, e]) {
      vertices.push(p.x, p.y, p.z)
      colors.push(rgb.r, rgb.g, rgb.b)
    }
  }
  for (let i = 0; i < segments; i++) {
    const d = (i * length) / segments
    const bridge =
      (theme === 2 && d > 180 && d < 440) || (theme === 1 && d > 320 && d < 400)
    ribbon(
      -7,
      7,
      0,
      bridge && theme === 1 ? (i % 2 ? 0xbc8052 : 0xcd9765) : style.road,
      i,
    )
    for (const side of [-1, 1]) {
      ribbon(side * 7, side * 7.74, 0, i % 4 < 2 ? style.edge : white, i)
      ribbon(side * 6.8, side * 7, 0.008, white, i)
      if (i % 4 === 0)
        ribbon(side * 2.15, side * 2.29, 0.012, night ? 0x76faff : 0xe5edff, i)
      if (!bridge)
        ribbon(
          side * 7.74,
          side * (theme === 2 ? 14 : 40),
          -0.04,
          style.grass,
          i,
        )
      if (i % 2 === 0) {
        add(
          'box',
          night ? 0x61eefb : bridge ? white : style.edge,
          d,
          side * 7.85,
          0.46,
          0.3,
          0.34,
          4.22,
        )
        add('post', white, d, side * 7.85, 0.36, 0.4, 0.86, 0.4)
      }
      if (circuit && i % 12 === 0) {
        add('post', 0x26344d, d, side * 8.2, 1.98, 0.14, 4, 0.14)
        for (let row = 0; row < 2; row++)
          for (let col = 0; col < 4; col++) {
            add(
              'box',
              (row + col) % 2 ? white : 0x252445,
              d,
              side * (8.44 + col * 0.5),
              3.76 - row * 0.5,
              0.51,
              0.51,
              0.09,
            )
          }
      }
      if (i % 6 !== 0 || bridge) continue
      const x = side * (10 + Math.sin(i) * 1.4)
      const h = 4 + Math.cos(i * 3) * 1.3
      if (night) {
        const height = 9 + Math.sin(i) * 5
        add(
          'box',
          i % 4 ? 0x52418f : 0x39408c,
          d,
          x * 1.45,
          height / 2,
          6,
          height,
          7,
        )
        for (let j = 2; j < height; j += 2)
          add(
            'box',
            i % 4 ? 0xffc86b : 0x65dffc,
            d,
            x * 1.45 - side * 3,
            j,
            0.2,
            0.76,
            4,
          )
        add('ball', 0xffffb0, d, x * 2, 21, 0.55, 0.55, 0.55)
      } else if (theme === 4) {
        add('box', 0xffb21c, d, x, 1.15, 0.55, 2.3, 3)
        for (let j = -1; j <= 1; j++)
          add('box', 0x383a52, d + j, x - side * 0.3, 1.25, 0.1, 1.55, 0.46)
        if (i % 24 === 0) {
          add('box', 0xffb521, d, x * 1.6, 7, 1.3, 14, 1.3)
          add('box', 0xffc127, d, x, 13, 17, 1, 1)
          add('post', 0x4a4962, d, x - side * 6, 10.7, 0.14, 4, 0.14)
          add('box', 0xff6c33, d, x - side * 6, 8.5, 1.8, 1.4, 1.8)
        }
      } else if (theme === 2) {
        add('post', 0xb17848, d, x, h / 2, 0.6, h, 0.6)
        for (const sign of [-1, 1])
          add('ball', 0x2bbd85, d, x + sign * 1.1, h, 3.8, 1, 2.6, -sign * 0.32)
        add('cone', white, d, x * 2, 1.4, 3, 5, 0.5)
        add('box', 0xff625c, d, x * 2, -0.65, 5, 1, 2)
      } else if (theme === 0 && i % 12 === 0) {
        const color = rainbow[(i / 12 + (side + 1)) % 6]
        add('post', white, d, x, 2, 0.08, 4, 0.08)
        add('ball', color, d, x, 4.9, 2.3, 3, 2.3)
        add('ball', white, d, x - 0.55, 5.4, 0.45, 0.6, 1.8)
      } else {
        add('post', 0x975938, d, x, 1, 0.72, 2, 0.72)
        if (theme === 0)
          add('ball', i % 4 ? 0x39b670 : 0x9ddd3e, d, x, 3, 3.6, h, 3.6)
        else
          for (let j = 0; j < 3; j++)
            add(
              'cone',
              theme === 3 && j > 0 ? white : j === 0 ? 0x218e76 : 0x40bc80,
              d,
              x,
              2 + j * 1.24,
              4 - j,
              h,
              4 - j,
            )
      }
      if (i % 18 === 0 && !night) {
        add(
          'ball',
          theme === 3 ? 0xc6e4ff : theme === 4 ? 0xe49b5c : 0x69b9ac,
          d,
          side * 34,
          0,
          26,
          22 + h,
          24,
        )
        add('ball', white, d, side * 25, 16, 21, 3, 7)
        add('ball', white, d, side * 26, 17, 10, 6, 7)
      }
    }
  }
  const surface = new T.BufferGeometry()
  surface.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  surface.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  scene.add(
    new T.Mesh(
      surface,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  )
  add(
    'box',
    theme === 2 ? 0x29bce8 : theme === 1 ? 0x48b8d9 : style.grass,
    0,
    0,
    circuit ? -11 : -7,
    900,
    0.4,
    900,
  )
  for (let d = 34; d < length - 38; d += 115) {
    if (theme === 0)
      rainbow.forEach((color, j) =>
        add('arch', color, d, 0, 0, 1 + j * 0.09, 1 + j * 0.09, 1),
      )
    if (theme === 3 || night)
      for (let j = 0; j < 5; j++)
        add(
          'arch',
          night ? rainbow[j] : 0xb5f4ff,
          d + j * 3,
          0,
          0,
          1,
          1,
          theme === 3 ? 4 : 1,
        )
    if (theme === 0)
      for (const side of [-1, 1]) {
        add('cone', white, d + 12, side * 15, 4, 4, 10, 4)
        for (const turn of [-0.74, 0.83])
          add('box', 0xff7850, d + 11, side * 15, 8, 0.64, 9, 0.48, turn)
      }
  }
  for (const side of [-1, 1])
    add('post', 0xff5048, -18, side * 7, 3.5, 0.8, 7, 0.8)
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 2; j++) {
      const color = (i + j) % 2 ? white : 0x292c53
      add('box', color, -18, (i - 7.5) * 0.92, 6.5 + j * 0.9, 0.94, 0.93, 0.6)
      add(
        'box',
        color,
        -18 + j * 0.85,
        (i - 7.5) * 0.86,
        0.022,
        0.87,
        0.035,
        0.86,
      )
    }
  const material = new T.MeshLambertMaterial()
  for (const [kind, items] of batches) {
    const mesh = new T.InstancedMesh(shapes[kind], material, items.length)
    items.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, new T.Color(color))
    })
    scene.add(mesh)
  }
  return { at, place, length: length - 18, shapes }
}
