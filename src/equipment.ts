import * as THREE from 'three'

type Part = (
  id: number,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  radius?: number,
) => THREE.Mesh
type Colors = Record<
  | 'paint'
  | 'roof'
  | 'trim'
  | 'rubber'
  | 'rim'
  | 'gold'
  | 'glass'
  | 'silver'
  | 'blue'
  | 'cherry'
  | 'amber',
  THREE.MeshStandardMaterial
>

export function buildEquipment(
  groups: THREE.Group[],
  piece: Part,
  colors: Colors,
) {
  const { paint, trim, rubber, rim, gold, glass, silver, blue, cherry, amber } =
    colors
  function pivot(id: number, x: number, y: number, z: number) {
    const joint = new THREE.Group()
    joint.position.set(x, y, z)
    groups[id].add(joint)
    return joint
  }
  function shape(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.name = 'feature'
    parent.add(mesh)
    return mesh
  }
  const sides = [-1, 1]
  // Passenger vehicles: long back section and a pair of sliding doors.
  const doors: THREE.Group[] = []
  for (const id of [6, 14]) {
    const stripe = id === 6 ? trim : rubber
    piece(id, paint, 0, 1.55, -1.02, 2.34, 2.15, 3.54, 0.19)
    piece(id, colors.roof, 0, 2.63, -0.94, 2.36, 0.25, 3.66, 0.125)
    piece(id, glass, 0, 2, -2.786, 1.91, 0.74, 0.07)
    piece(id, trim, 0, 0.62, -2.76, 2.31, 0.21, 0.23)
    piece(id, rim, 0, 2.73, 0.58, 1.48, 0.37, 0.22, 0.1)
    for (let i = -2; i <= 2; i++)
      piece(id, amber, i * 0.235, 2.74, 0.7, 0.14, 0.12, 0.04)
    for (const side of sides) {
      piece(id, cherry, side * 0.9, 1.09, -2.797, 0.24, 0.32, 0.065)
      piece(id, stripe, side * 1.199, 1.39, -0.96, 0.064, 0.15, 3.17)
      for (let i = 0; i < 3; i++)
        piece(id, glass, side * 1.172, 2, -2.29 + i * 0.71, 0.062, 0.74, 0.62)
      piece(id, rubber, side * 1.217, 1.65, 0.04, 0.05, 1.46, 0.94)
      // The open doors reveal handrails and two contrasting steps.
      for (const z of [-0.29, 0.37])
        piece(id, gold, side * 1.25, 1.72, z, 0.025, 1.02, 0.044)
      for (const y of [1.02, 1.18])
        piece(id, silver, side * 1.25, y, 0.04, 0.026, 0.062, 0.7)
      for (const dir of sides) {
        const door = pivot(id, side * 1.309, 1.65, 0.04 + dir * 0.225)
        door.userData.dir = dir
        door.add(piece(id, paint, 0, 0, 0, 0.065, 1.42, 0.423))
        door.add(piece(id, glass, side * 0.046, 0.31, 0, 0.04, 0.71, 0.33))
        door.add(piece(id, amber, side * 0.046, -0.26, 0, 0.05, 0.09, 0.35))
        doors.push(door)
      }
    }
    if (id === 14) {
      for (const x of [-0.87, 0.87])
        piece(id, cherry, x, 2.73, 0.58, 0.22, 0.22, 0.25, 0.1)
      shape(
        groups[id],
        new THREE.CylinderGeometry(0.24, 0.24, 0.08, 8),
        cherry,
        1.24,
        1.32,
        -0.81,
      ).rotation.z = Math.PI / 2
      piece(id, trim, 1.287, 1.32, -0.81, 0.034, 0.08, 0.34)
    }
  }
  // Crane: hook stays vertical while the boom pivots.
  piece(7, rim, 0, 1.85, -1.21, 1.85, 0.6, 1.34, 0.17)
  piece(7, paint, 0, 2.24, -1.35, 2.1, 0.67, 1, 0.12)
  const boom = pivot(7, 0.36, 2.49, -1.38)
  boom.add(piece(7, amber, 0, 0, 1.36, 0.46, 0.44, 3.14, 0.08))
  boom.add(piece(7, rim, 0, 0, 2.98, 0.31, 0.29, 0.87))
  for (let i = 0; i < 3; i++)
    boom.add(piece(7, rubber, 0, 0, 1.68 + i * 0.23, 0.47, 0.46, 0.11))
  const hook = pivot(7, 0, 0, 0)
  hook.add(piece(7, rubber, 0, -0.45, 0, 0.047, 0.96, 0.047))
  hook.add(piece(7, gold, 0, -0.94, 0, 0.27, 0.25, 0.25))
  shape(
    hook,
    new THREE.TorusGeometry(0.145, 0.047, 10, 24, Math.PI * 1.6),
    rim,
    0,
    -1.18,
    0,
  ).rotation.set(0, Math.PI / 2, Math.PI / 2)
  // Distinct two-tone police livery and illuminated light bar.
  const redLamp = cherry.clone(),
    blueLamp = blue.clone()
  piece(8, rubber, 0, 2.77, -0.05, 1.86, 0.12, 0.48)
  piece(8, redLamp, -0.44, 2.93, -0.05, 0.84, 0.28, 0.41, 0.12)
  piece(8, blueLamp, 0.44, 2.93, -0.05, 0.84, 0.28, 0.41, 0.12)
  for (const side of sides) {
    piece(8, blue, side * 1.205, 1.21, 0, 0.048, 0.49, 3.16)
    shape(
      groups[8],
      new THREE.CylinderGeometry(0.285, 0.22, 0.084, 6),
      gold,
      side * 1.247,
      1.19,
      0.06,
    ).rotation.z = (-side * Math.PI) / 2
    piece(8, trim, side * 1.29, 1.21, 0.06, 0.05, 0.09, 0.28)
  }
  piece(8, blue, 0, 1.632, 1.39, 1.48, 0.045, 0.62)
  // Tilted mixer with bands and raised fins around the rotating drum.
  const drumMount = pivot(9, 0, 2.25, -1.41)
  drumMount.rotation.x = 0.24
  const drum = new THREE.Group()
  drumMount.add(drum)
  function band(
    z: number,
    front: number,
    back: number,
    length: number,
    material: THREE.Material,
  ) {
    const part = shape(
      drum,
      new THREE.CylinderGeometry(front, back, length, 40),
      material,
      0,
      0,
      z,
    )
    part.rotation.x = Math.PI / 2
  }
  band(0.64, 0.61, 0.93, 0.5, trim)
  band(0.13, 0.93, 0.93, 0.54, blue)
  band(-0.51, 0.93, 0.43, 0.78, trim)
  band(-0.94, 0.48, 0.48, 0.15, blue)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    drum.add(
      piece(
        9,
        amber,
        0.929 * Math.sin(a),
        0.929 * Math.cos(a),
        0.13,
        0.25,
        0.07,
        0.48,
      ),
    )
    drum.children[drum.children.length - 1].rotation.z = -a
  }
  piece(9, rim, 0, 1.54, -2.14, 1.06, 0.25, 0.78)
  // Tracked vehicles share a tread design.
  for (const id of [10, 13]) {
    for (const side of sides) {
      piece(id, rubber, side * 1.13, 0.51, 0, 0.55, 1, 3.68, 0.27)
      for (let i = -2; i <= 2; i++) {
        const hub = shape(
          groups[id],
          new THREE.CylinderGeometry(0.303, 0.303, 0.13, 24),
          gold,
          side * 1.402,
          0.5,
          i * 0.65,
        )
        hub.rotation.z = Math.PI / 2
      }
      for (let i = 0; i < 13; i++)
        piece(id, rim, side * 1.14, 0.076, -1.5 + i * 0.25, 0.61, 0.145, 0.12)
    }
  }
  const blade = pivot(10, 0, 0.47, 2.38)
  blade.add(piece(10, amber, 0, 0, 0, 3.07, 0.87, 0.22, 0.09))
  blade.add(piece(10, silver, 0, -0.37, 0.14, 3.13, 0.17, 0.15))
  for (const side of sides) {
    blade.add(piece(10, gold, side * 1.48, 0.01, 0.13, 0.13, 0.84, 0.44))
    blade.add(piece(10, rim, side * 1.09, 0, -0.46, 0.15, 0.18, 0.91))
  }
  for (let i = -3; i <= 3; i++)
    blade.add(piece(10, rim, i * 0.39, -0.35, 0.226, 0.07, 0.07, 0.04))
  piece(10, rubber, 0.89, 2.07, 1.22, 0.16, 1.15, 0.16)
  const bed = pivot(11, 0, 1.49, -1.99)
  bed.add(piece(11, gold, 0, 0.06, 0.81, 2.46, 0.14, 1.69))
  for (const side of sides) {
    bed.add(piece(11, amber, side * 1.19, 0.51, 0.78, 0.16, 0.93, 1.8))
    for (let i = 0; i < 4; i++)
      bed.add(
        piece(11, gold, side * 1.29, 0.52, 0.16 + i * 0.42, 0.08, 0.83, 0.13),
      )
  }
  bed.add(piece(11, amber, 0, 0.72, 1.55, 2.55, 1.4, 0.16))
  bed.add(piece(11, amber, 0, 0.48, -0.06, 2.43, 0.87, 0.11))
  const roller = pivot(12, 0, 0.54, 2.17)
  for (const side of sides) {
    piece(12, paint, side * 1.25, 0.54, 1.77, 0.16, 0.33, 1.19)
    shape(
      roller,
      new THREE.CylinderGeometry(0.39, 0.39, 0.1, 32),
      gold,
      side * 1.16,
      0,
      0,
    ).rotation.z = Math.PI / 2
  }
  shape(
    roller,
    new THREE.CylinderGeometry(0.54, 0.54, 2.23, 48),
    silver,
    0,
    0,
    0,
  ).rotation.z = Math.PI / 2
  roller.add(piece(12, rim, 0, 0.53, 0, 2.2, 0.048, 0.08))
  // Excavator arm along the visible side, with a hinged outward bucket.
  // Step the widths at the arm joint and bucket lip to keep their side faces distinct.
  const arm = pivot(13, 1.32, 1.47, -0.68)
  arm.add(piece(13, amber, 0, 0.82, 0.62, 0.36, 2.37, 0.35, 0.1))
  arm.children[0].rotation.x = 0.65
  arm.add(piece(13, gold, 0, 1.47, 1.76, 0.32, 2.05, 0.32, 0.08))
  arm.children[1].rotation.x = -1.08
  arm.add(piece(13, rim, 0, 0.74, 2.63, 0.27, 1.03, 0.28))
  for (const [y, z] of [
    [0, 0],
    [1.66, 1.27],
    [1.04, 2.62],
  ]) {
    shape(
      arm,
      new THREE.CylinderGeometry(0.21, 0.21, 0.42, 24),
      rim,
      0,
      y,
      z,
    ).rotation.z = Math.PI / 2
  }
  arm.add(piece(13, gold, 0, 0.12, 2.91, 0.84, 0.63, 0.42, 0.1))
  arm.add(piece(13, amber, 0, -0.16, 2.66, 0.88, 0.15, 0.86))
  // Municipal service trucks.
  shape(
    groups[15],
    new THREE.CylinderGeometry(0.84, 0.84, 1.8, 36),
    silver,
    0,
    2.06,
    -1.24,
  ).rotation.x = Math.PI / 2
  for (const z of [-1.91, -0.58]) {
    shape(
      groups[15],
      new THREE.CylinderGeometry(0.87, 0.87, 0.16, 36),
      blue,
      0,
      2.06,
      z,
    ).rotation.x = Math.PI / 2
  }
  piece(15, blue, 0, 2.9, -1.22, 0.65, 0.16, 0.56)
  piece(15, blue, 0, 0.69, -2.21, 2.5, 0.19, 0.19)
  const spray = pivot(15, 0, 0.68, -2.24)
  for (const side of sides) {
    for (let i = 0; i < 9; i++) {
      shape(
        spray,
        new THREE.SphereGeometry(0.065, 10, 8),
        glass,
        side * (0.47 + i * 0.13),
        0,
        -0.2 - (i % 3) * 0.21,
      )
    }
  }
  const green = new THREE.MeshStandardMaterial({ color: '#51c357' })
  piece(16, green, 0, 2.02, -1.15, 2.41, 1.34, 1.76, 0.17)
  const lid = pivot(16, 0, 2.72, -0.36)
  lid.add(piece(16, rubber, 0, 0, -0.83, 2.54, 0.17, 1.84))
  lid.add(piece(16, green, 0, -0.5, -1.77, 2.47, 1, 0.19))
  for (const side of sides) {
    for (let j = 0; j < 3; j++)
      piece(
        16,
        trim,
        side * 1.22,
        2.08,
        -0.72 - j * 0.42,
        0.06,
        0.64,
        0.17,
      ).rotation.x = -0.42
  }
  // Twin racing stripes and a broad spoiler.
  for (const side of sides) {
    piece(17, trim, side * 0.23, 1.637, 1.4, 0.19, 0.034, 0.68)
    piece(17, cherry, side * 0.23, 2.76, -0.33, 0.19, 0.036, 2.14)
    piece(17, rim, side * 0.78, 1.93, -1.83, 0.12, 0.94, 0.14)
    piece(17, rubber, side * 1.26, 2.37, -1.94, 0.13, 0.39, 0.72)
  }
  piece(17, paint, 0, 2.37, -1.94, 2.56, 0.16, 0.56)

  // Tow truck with a hinged underlift and wheel cradles.
  piece(18, amber, 0, 2.83, 0.46, 1.52, 0.24, 0.37, 0.11)
  piece(18, rubber, 0, 1.58, -1.24, 2.33, 0.2, 1.77)
  const liftArm = pivot(18, 0, 2.04, -0.62)
  liftArm.add(piece(18, amber, 0, 0, -0.96, 0.53, 0.45, 2, 0.09))
  liftArm.add(piece(18, silver, 0, -0.43, -1.96, 0.28, 1.1, 0.27))
  liftArm.add(piece(18, rubber, 0, -0.93, -1.96, 2.32, 0.21, 0.31))
  for (const side of sides) {
    piece(18, paint, side * 0.56, 1.97, -0.62, 0.39, 0.93, 0.66)
    liftArm.add(piece(18, amber, side * 0.87, -0.92, -2.22, 0.34, 0.22, 0.76))
    for (let j = 0; j < 4; j++)
      piece(
        18,
        amber,
        side * 1.18,
        1.58,
        -0.58 - j * 0.4,
        0.05,
        0.19,
        0.22,
      ).rotation.x = -0.5
  }
  // Rear hinges rotate in opposite directions so both doors open outward.
  const cargoDoors: { hinge: THREE.Group; side: number }[] = []
  for (const id of [19, 20]) {
    piece(id, trim, 0, 2.16, -1.23, 2.42, 1.64, 1.82, 0.16)
    piece(id, paint, 0, 2.98, -1.23, 2.47, 0.17, 1.87, 0.08)
    piece(id, rubber, 0, 2.13, -2.15, 2.12, 1.38, 0.06)
  }
  for (const side of sides) {
    const hinge = pivot(19, side * 1.09, 2.14, -2.2)
    cargoDoors.push({ hinge, side })
    hinge.add(piece(19, paint, -side * 0.54, 0, 0, 1.06, 1.41, 0.11))
    hinge.add(piece(19, silver, -side * 0.89, 0, -0.09, 0.11, 0.4, 0.1))
    piece(19, gold, side * 1.23, 2.18, -1.22, 0.09, 0.81, 0.91)
    piece(19, amber, side * 1.29, 2.38, -1.22, 0.04, 0.45, 0.18)
    for (let i = 0; i < 3; i++)
      piece(19, paint, side * 1.23, 1.56, -0.81 - i * 0.42, 0.06, 0.09, 0.29)
    // Raised paw badge.
    piece(20, paint, side * 1.24, 2.06, -1.21, 0.12, 0.46, 0.67, 0.06)
    for (let i = -1; i <= 1; i++)
      shape(
        groups[20],
        new THREE.SphereGeometry(0.135, 12, 10),
        paint,
        side * 1.23,
        2.56 - 0.12 * Math.abs(i),
        -1.21 + i * 0.34,
      )
  }
  piece(20, amber, 0, 2.83, 0.5, 0.56, 0.26, 0.52, 0.12)
  const ramp = pivot(20, 0, 1.44, -2.21)
  ramp.add(piece(20, paint, 0, 0.72, 0, 2.13, 1.45, 0.14))
  for (let i = 0; i < 5; i++)
    ramp.add(piece(20, trim, 0, 0.17 + i * 0.27, 0.09, 1.88, 0.08, 0.06))
  let turns = 0
  return function update(
    id: number,
    amount: number,
    time: number,
    spin: number,
    lights: boolean,
    dt: number,
    reach = 3.37,
  ) {
    for (const door of doors)
      door.position.z = 0.04 + door.userData.dir * (0.225 + amount * 0.42)
    boom.scale.z = reach / 3.37
    boom.rotation.x = -0.335 - amount * 0.295
    hook.position.set(
      0.36,
      2.49 - Math.sin(boom.rotation.x) * reach,
      -1.38 + Math.cos(boom.rotation.x) * reach,
    )
    hook.scale.y = 0.52 + amount * 0.36
    redLamp.emissive.set(amount || lights ? '#ff5848' : '#000000')
    blueLamp.emissive.set(amount || lights ? '#32baff' : '#000000')
    if (id === 9 || id === 12)
      turns = (turns + dt * amount * 2.3) % (Math.PI * 2)
    drum.rotation.z = amount ? turns : 0
    blade.position.y = 0.47 + amount * 0.46
    bed.rotation.x = -amount * 0.65
    roller.rotation.x = spin + (amount ? turns : 0)
    arm.rotation.x = 0.24 - amount * 0.47
    liftArm.rotation.x = -0.35 + amount * 0.69
    for (const { hinge, side } of cargoDoors)
      hinge.rotation.y = -side * amount * 1.82
    ramp.rotation.x = -amount * 2.72
    lid.rotation.x = amount * 0.7
    spray.visible = id === 15 && amount > 0
    spray.children.forEach(
      (drop, i) =>
        (drop.position.y = 0.1 - ((time * 1.4 + i * 0.27) % 1) * 0.65),
    )
  }
}

export const siteReach = 5.1
