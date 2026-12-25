import { fleet, finishIndex, finishes } from './fleet'
import { buildEquipment, siteReach } from './equipment'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

export function createCar(
  canvas: HTMLCanvasElement,
  context: WebGL2RenderingContext,
) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    context,
  })
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-4, 4, 3, -3, 0.1, 50)
  camera.position.set(0, 3.4, 13)
  camera.lookAt(0, 0, 0)

  function lightStudio() {
    const studio = new RoomEnvironment()
    const generator = new THREE.PMREMGenerator(renderer)
    scene.environment?.dispose()
    scene.environment = generator.fromScene(studio, 0.035).texture
    scene.environmentIntensity = 0.48
    studio.dispose()
    generator.dispose()
  }
  lightStudio()
  canvas.addEventListener('webglcontextrestored', lightStudio)
  const sun = new THREE.DirectionalLight(0xfff3d7, 1.72)
  sun.position.set(-3, 6, 4)
  scene.add(sun, new THREE.HemisphereLight(0xfffffa, 0xffd4ad, 0.76))
  const group = new THREE.Group()
  scene.add(group)
  const wheels: THREE.Group[] = []
  const eyes: THREE.Mesh[] = []
  const body = new THREE.Group()
  group.add(body)
  function surface(color: string, roughness = 0.38) {
    return new THREE.MeshStandardMaterial({ color, roughness })
  }
  const paint = surface('#ff6030', 0.24)
  const roof = surface('#fff6d7')
  const hub = surface('#ffae14')
  const badges: THREE.Mesh[] = []
  const wheelCenters: THREE.Mesh[] = []
  const hubShapes = [48, 6, 5, 8, 4, 12].map((sides, i) => {
    const radius = i === 0 ? 0.165 : 0.22
    return new THREE.CylinderGeometry(radius, radius, 0.05, sides)
  })
  const layers: THREE.Mesh[][] = Array.from({ length: 8 }, () => [])
  let layer = 1
  const trim = surface('#fff6d7')
  const rubber = surface('#23314b', 0.66)
  const rim = surface('#415375')
  const glass = surface('#58c7e6', 0.19)
  const black = surface('#101831')
  const pink = surface('#ff7867')
  const bulb = surface('#fff9ce')
  const gold = surface('#ffae14')
  const silver = surface('#bbdeed')
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const glints = new THREE.MeshBasicMaterial({ color: 0xc1f6ff })
  const lamps: THREE.Mesh[] = []
  function add(
    parent: THREE.Object3D,
    shape: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new THREE.Mesh(shape, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    if (parent === body && layer) layers[layer].push(mesh)
    return mesh
  }
  function box(
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    radius: number,
  ) {
    return add(
      body,
      new RoundedBoxGeometry(width, height, depth, 5, radius),
      material,
      x,
      y,
      z,
    )
  }
  function oval(
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
  ) {
    const mesh = add(
      body,
      new THREE.SphereGeometry(1, 32, 22),
      material,
      x,
      y,
      z,
    )
    mesh.scale.set(width, height, depth)
    return mesh
  }
  // The front faces +Z. All body heights are relative to the tyre contact plane.
  box(rubber, 0, 0.53, 0, 2.12, 0.4, 3.41, 0.19)
  layer = 3
  const motor = [box(rim, 0, 1.03, 0.64, 1.26, 0.67, 1.1, 0.13)]
  for (const x of [-0.4, 0, 0.4])
    motor.push(box(silver, x, 1.4, 0.64, 0.22, 0.22, 0.95, 0.08))
  motor.push(box(gold, 0, 1.03, 1.21, 0.65, 0.35, 0.12, 0.05))
  for (const mesh of motor) mesh.visible = false
  layer = 4
  box(paint, 0, 1.04, 0, 2.4, 1.18, 3.87, 0.44)
  const cabin = new THREE.Group()
  body.add(cabin)
  const cabinPiece = (item: THREE.Mesh) => {
    cabin.add(item)
    return item
  }
  cabinPiece(box(paint, 0, 1.86, -0.32, 2.17, 1.53, 2.68, 0.48))
  layer = 6
  cabinPiece(box(glass, 0, 2.025, -0.29, 2.19, 1.02, 2.7, 0.38))
  layer = 4
  cabinPiece(box(roof, 0, 2.52, -0.33, 2.23, 0.34, 2.69, 0.18))
  box(trim, 0, 0.68, 1.86, 2.14, 0.26, 0.35, 0.125)
  box(trim, 0, 0.68, -1.86, 2.14, 0.26, 0.35, 0.125)
  box(rim, 0, 0.68, -2.04, 0.61, 0.22, 0.05, 0.024)
  box(gold, 0, 0.71, -2.07, 0.48, 0.12, 0.03, 0.014)
  cabinPiece(box(roof, 0, 2.64, -0.31, 1.86, 0.14, 2.18, 0.07))
  cabinPiece(box(rim, 0, 2.705, -0.32, 1.39, 0.052, 1.31, 0.026))
  cabinPiece(box(glass, 0, 2.731, -0.32, 1.29, 0.035, 1.21, 0.017))
  const star = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5
    const r = i % 2 ? 0.135 : 0.257
    star.lineTo(Math.sin(angle) * r, Math.cos(angle) * r)
  }
  star.closePath()
  const heart = new THREE.Shape()
  heart.moveTo(0, -0.26)
  heart.bezierCurveTo(-0.53, 0.1, -0.18, 0.39, 0, 0.16)
  heart.bezierCurveTo(0.18, 0.39, 0.53, 0.1, 0, -0.26)
  const flash = new THREE.Shape()
  flash.moveTo(0.02, 0.27)
  flash.lineTo(-0.21, -0.03)
  flash.lineTo(-0.03, -0.03)
  flash.lineTo(-0.1, -0.27)
  flash.lineTo(0.22, 0.04)
  flash.lineTo(0.04, 0.04)
  flash.lineTo(0.14, 0.27)
  flash.closePath()
  const decals = [star, heart, flash].map(
    (shape) =>
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.014,
        bevelSize: 0.021,
        bevelThickness: 0.015,
        bevelSegments: 4,
      }),
  )
  const inks = [trim, surface('#ff346d'), gold]
  for (const side of [-1, 1]) {
    layer = 5
    const x = side
    cabinPiece(box(paint, x * 1.065, 1.97, -0.45, 0.12, 0.9, 0.116, 0.057))
    for (const z of [0.81, -1.41]) {
      cabinPiece(
        box(paint, x * 0.92, 1.99, z, 0.19, 0.94, 0.19, 0.094),
      ).rotation.y = x * 0.75
    }
    box(paint, x * 1.18, 1.13, 0.04, 0.065, 0.77, 1.14, 0.03)
    box(trim, x * 1.195, 1.445, -0.21, 0.08, 0.082, 0.3, 0.04)
    // Keep the sill proud of the door panel to avoid coplanar faces during rotation.
    box(trim, x * 1.2, 0.78, 0, 0.065, 0.14, 1.28, 0.032)
    box(rim, x * 1.15, 1.7, 0.77, 0.35, 0.095, 0.13, 0.047)
    oval(trim, x * 1.34, 1.81, 0.78, 0.19, 0.175, 0.13)
    oval(silver, x * 1.34, 1.81, 0.663, 0.13, 0.12, 0.025)
    layer = 7
    oval(surface('#bd1931'), x * 0.775, 1.18, -1.9, 0.215, 0.22, 0.075)
    oval(gold, x * 0.775, 1.235, -1.969, 0.118, 0.064, 0.018)
    layer = 6
    const eye = oval(black, x * 0.453, 2.01, 1.066, 0.086, 0.131, 0.032)
    eyes.push(eye)
    const sparkle = add(
      eye,
      new THREE.SphereGeometry(1, 12, 12),
      white,
      -0.26,
      0.34,
      0.91,
    )
    sparkle.scale.set(0.29, 0.2, 0.35)
    layer = 7
    const lamp = oval(trim, x * 0.724, 1.205, 1.898, 0.296, 0.293, 0.115)
    lamp.name = 'light'
    oval(gold, x * 0.724, 1.205, 1.979, 0.235, 0.235, 0.068).name = 'light'
    oval(bulb, x * 0.724, 1.207, 2.016, 0.192, 0.195, 0.065).name = 'light'
    const glow = oval(white, x * 0.724, 1.2, 2.1, 0.21, 0.21, 0.06)
    glow.name = 'light'
    lamps.push(glow)
    oval(pink, x * 0.445, 1.125, 1.937, 0.105, 0.049, 0.013)
    layer = 5
    const badge = add(body, decals[0], trim, x * 1.22, 1.14, 0.07)
    badges.push(badge)
    badge.rotation.y = (x * Math.PI) / 2
    for (const z of [-1.16, 1.16]) {
      const wheel = new THREE.Group()
      wheel.position.set(x * 1.12, 0.536, z)
      group.add(wheel)
      wheels.push(wheel)
      function disc(
        mat: THREE.Material,
        offset: number,
        radius: number,
        thickness: number,
      ) {
        const disc = add(
          wheel,
          new THREE.CylinderGeometry(radius, radius, thickness, 48),
          mat,
          side * offset,
          0,
          0,
        )
        disc.rotation.z = Math.PI / 2
      }
      disc(rubber, 0, 0.467, 0.42)
      for (const edge of [-0.104, 0.104]) {
        const ring = add(
          wheel,
          new THREE.TorusGeometry(0.414, 0.121, 18, 56),
          rubber,
          edge,
          0,
          0,
        )
        ring.rotation.y = Math.PI / 2
      }
      disc(rim, 0.21, 0.358, 0.046)
      disc(trim, 0.237, 0.315, 0.047)
      const center = add(wheel, hubShapes[0], hub, side * 0.27, 0, 0)
      center.rotation.z = Math.PI / 2
      wheelCenters.push(center)
      for (let i = 0; i < 5; i++) {
        const angle = i * Math.PI * 0.4
        add(
          wheel,
          new THREE.SphereGeometry(0.033, 12, 10),
          rim,
          x * 0.255,
          0.241 * Math.cos(angle),
          0.241 * Math.sin(angle),
        )
      }
      wheel.traverse((child) => (child.name = 'wheel'))
    }
  }
  layer = 7
  const smile = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.247, 1.184, 1.948),
    new THREE.Vector3(0, 1.066, 1.948),
    new THREE.Vector3(0.247, 1.184, 1.948),
  ])
  add(body, new THREE.TubeGeometry(smile, 24, 0.033, 12, false), black, 0, 0, 0)
  for (const x of [-0.247, 0.247])
    oval(black, x, 1.184, 1.948, 0.033, 0.033, 0.033)
  for (const x of [-0.735, -0.623]) {
    box(glints, x, 2.15, 1.05, 0.048, 0.198, 0.031, 0.015).rotation.z = -0.49
  }
  layer = 0
  // Use the same chassis for every toy. The short cab leaves room for the rear equipment.
  const equipment = Array.from(
    { length: fleet.length },
    () => new THREE.Group(),
  )
  body.add(...equipment)
  const cherry = surface('#f22135')
  const blue = surface('#2089ed')
  const amber = surface('#ffcd24')
  const beacons = surface('#fe4957')
  function piece(
    id: number,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.04,
  ) {
    const part = box(material, x, y, z, w, h, d, r)
    equipment[id].add(part)
    part.name = 'feature'
    return part
  }
  for (const id of [1, 2]) {
    piece(id, rubber, 0, 2.73, 0.54, 1.47, 0.09, 0.38)
    piece(id, beacons, -0.47, 2.85, 0.54, 0.48, 0.21, 0.32, 0.08)
    piece(id, blue, 0.47, 2.85, 0.54, 0.48, 0.21, 0.32, 0.08)
    piece(id, trim, 0, 2.84, 0.54, 0.45, 0.2, 0.32)
  }
  piece(1, paint, 0, 1.96, -1.13, 2.32, 1.1, 1.54, 0.13)
  const ladder = new THREE.Group()
  ladder.name = 'ladder'
  equipment[1].add(ladder)
  ladder.position.set(0, 2.86, -1.66)
  piece(1, rim, 0, 2.67, -1.51, 0.83, 0.33, 0.49)
  for (const side of [-1, 1]) {
    piece(1, rim, side * 1.16, 1.99, -1.14, 0.05, 0.8, 1.09)
    for (let i = 0; i < 5; i++)
      piece(1, silver, side * 1.2, 1.69 + i * 0.15, -1.14, 0.05, 0.114, 1.02)
    ladder.add(piece(1, gold, side * 0.27, 0, 1.18, 0.095, 0.13, 2.46))
  }
  for (let i = 0; i < 9; i++)
    ladder.add(piece(1, trim, 0, 0, i * 0.28, 0.55, 0.09, 0.1))
  piece(2, trim, 0, 2.13, -1.16, 2.38, 1.5, 1.65, 0.17)
  piece(2, cherry, 0, 1.62, -1.16, 2.41, 0.19, 1.66)
  for (const side of [-1, 1]) {
    piece(2, cherry, side * 1.2, 2.24, -1.16, 0.065, 0.68, 0.225)
    piece(2, cherry, side * 1.2, 2.24, -1.16, 0.065, 0.225, 0.68)
    piece(2, glass, side * 0.51, 2.29, -1.975, 0.83, 0.62, 0.08)
  }
  piece(3, amber, 0, 2.17, -1.2, 2.5, 1.7, 1.8, 0.1)
  for (const side of [-1, 1]) {
    for (const z of [-0.39, -2])
      piece(3, trim, side * 1.24, 2.22, z, 0.09, 1.46, 0.095)
    for (let i = 0; i < 4; i++)
      piece(3, gold, side * 1.25, 2.22, -0.69 - i * 0.34, 0.04, 1.22, 0.087)
    piece(3, trim, side * 0.56, 2.23, -2.11, 1.06, 1.34, 0.07)
    piece(3, rim, side * 0.16, 2.23, -2.16, 0.083, 0.43, 0.07)
  }
  piece(4, rubber, 0.78, 2.06, 1.42, 0.15, 1.09, 0.16)
  piece(4, rim, 0.78, 2.63, 1.42, 0.26, 0.12, 0.26)
  for (const side of [-1, 1])
    piece(4, paint, side * 1.17, 1.62, -1.18, 0.64, 0.16, 1.59, 0.08)
  piece(5, rubber, 0, 2.75, -0.12, 1.26, 0.1, 0.47)
  piece(5, amber, 0, 2.93, -0.12, 1.18, 0.35, 0.44, 0.11)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      piece(
        5,
        i % 2 ? rubber : trim,
        side * 1.199,
        1.38,
        -1.27 + i * 0.28,
        0.05,
        0.13,
        0.28,
        0.01,
      )
    }
  }
  const updateEquipment = buildEquipment(equipment, piece, {
    paint,
    roof,
    trim,
    rubber,
    rim,
    gold,
    glass,
    silver,
    blue,
    cherry,
    amber,
  })
  // Moving panels sit over the shared shell only in the small car's exploration view.
  const panels = new THREE.Group()
  body.add(panels)
  panels.visible = false
  const opening = new Map<string, boolean>()
  const hinges = [-1, 1].map((side) => {
    const hinge = new THREE.Group()
    panels.add(hinge)
    hinge.position.set(side * 1.24, 1.14, 0.61)
    const inner = box(black, side * 1.234, 1.15, 0, 0.03, 0.75, 1.14, 0.015)
    const seat = box(rim, side * 1.25, 1, 0, 0.03, 0.35, 0.83, 0.015)
    const interior = box(rim, side * 1.1, 1.98, 0.04, 0.04, 0.74, 0.98, 0.015)
    const door = box(paint, side * 0.043, 0, -0.56, 0.08, 0.84, 1.17, 0.035)
    const glassPane = box(
      glass,
      side * 0.04,
      0.81,
      -0.56,
      0.045,
      0.78,
      1.08,
      0.02,
    )
    const handle = box(
      trim,
      side * 0.099,
      0.21,
      -0.83,
      0.074,
      0.084,
      0.32,
      0.03,
    )
    panels.add(inner, seat, interior)
    hinge.add(door, glassPane, handle)
    door.name = handle.name = '车门'
    glassPane.name = interior.name = '车窗'
    return { hinge, glassPane, side }
  })
  const trunk = new THREE.Group()
  panels.add(trunk)
  trunk.position.set(0, 1.56, -1.98)
  trunk.add(
    box(paint, 0, -0.39, -0.055, 1.18, 0.78, 0.11, 0.05),
    box(trim, 0, -0.52, -0.15, 0.4, 0.1, 0.09, 0.04),
  )
  trunk.children.forEach((child) => (child.name = '后备箱'))
  panels.add(
    box(black, 0, 1.16, -1.95, 1.14, 0.74, 0.055, 0.025),
    box(gold, 0, 1, -1.99, 0.57, 0.36, 0.08, 0.035),
  )
  const wipers = [-0.45, 0.45].map((x) => {
    const pivot = new THREE.Group()
    pivot.position.set(x, 1.59, 1.1)
    const blade = box(rubber, 0, 0.28, 0, 0.05, 0.6, 0.05, 0.02)
    blade.name = '雨刷'
    pivot.add(blade)
    panels.add(pivot)
    return pivot
  })
  function explore(enabled: boolean) {
    panels.visible = enabled
    opening.clear()
    if (enabled) for (const badge of badges) badge.visible = false
    else decorate(selected)
    previousPose = ''
  }
  function togglePanel(name: string) {
    const enabled = !opening.get(name)
    opening.set(name, enabled)
    previousPose = ''
    return enabled
  }
  let lastPanelFrame = 0
  function animatePanels(dt: number, time: number) {
    const ease = (value: number, target: number) =>
      THREE.MathUtils.damp(value, target, 9, dt)
    for (const { side, hinge, glassPane } of hinges) {
      hinge.rotation.y = ease(
        hinge.rotation.y,
        opening.get('车门') ? -side * 1.12 : 0,
      )
      glassPane.scale.y = ease(
        glassPane.scale.y,
        opening.get('车窗') ? 0.08 : 1,
      )
      glassPane.position.y = 0.42 + 0.39 * glassPane.scale.y
    }
    trunk.rotation.x = ease(trunk.rotation.x, opening.get('后备箱') ? 1.75 : 0)
    for (const pivot of wipers)
      pivot.rotation.z = opening.get('雨刷') ? Math.sin(time * 6) * 1.04 : 1.39
  }
  let selected = 0
  let activated = false
  let lift = 0
  let lastTime = 0
  function decorate(id: number) {
    roof.color.set(finishes.roof[finishIndex(id, 'roof')])
    const style = finishIndex(id, 'hub')
    hub.color.set(finishes.hub[style])
    for (const center of wheelCenters) center.geometry = hubShapes[style]
    const sticker = finishIndex(id, 'badge')
    for (const badge of badges) {
      // Leave sliding doors and the police shield unobstructed.
      const side = Math.sign(badge.position.x)
      if (id === 6 || id === 14) badge.position.set(side * 1.18, 1.01, -2.05)
      else if (id === 8) badge.position.set(side * 1.24, 1.21, -0.64)
      else badge.position.set(side * 1.22, 1.14, 0.07)
      badge.visible = sticker < decals.length
      badge.geometry = decals[sticker] ?? decals[0]
      badge.material = inks[sticker] ?? trim
    }
    previousPose = ''
  }
  // The motor is hidden once the body shell covers the chassis.
  function assemble(step: number) {
    layers.forEach((meshes, index) => {
      for (const mesh of meshes)
        mesh.visible = index === 3 ? step === 3 : index <= step
    })
    for (const wheel of wheels) wheel.visible = step >= 2
    if (step >= 5) decorate(selected)
    previousPose = ''
  }
  function select(id: number) {
    panels.visible = false
    decorate(id)
    selected = id
    activated = false
    lift = 0
    equipment.forEach((parts, index) => (parts.visible = index === id))
    const compact = [1, 2, 3, 7, 9, 11, 15, 16, 18, 19, 20].includes(id)
    cabin.scale.z = compact ? 0.48 : 1
    cabin.position.z = compact ? 0.54 : 0
    for (const wheel of wheels) {
      wheel.visible =
        id !== 10 && id !== 13 && !(id === 12 && wheel.position.z > 0)
      const big = id === 4 && wheel.position.z < 0
      wheel.scale.setScalar(big ? 1.47 : 1)
      wheel.position.y = big ? 0.79 : 0.536
    }
    previousPose = ''
  }
  function feature() {
    activated = !activated
  }
  function thumbnail(color: string, id: number, active = false) {
    const oldID = selected
    const oldColor = paint.color.clone()
    const oldActive = activated
    const oldLift = lift
    const ratio = renderer.getPixelRatio()
    const size = renderer.getSize(new THREE.Vector2())
    const { left, right, top, bottom } = camera
    renderer.setDrawingBufferSize(300, 242, 1)
    Object.assign(camera, {
      left: -2.55,
      right: 2.55,
      top: 2.057,
      bottom: -2.057,
    })
    camera.updateProjectionMatrix()
    select(id)
    paint.color.set(color)
    if (active) {
      activated = true
      lift = 1
    }
    render(active && id !== 18 ? -2.32 : -1.04, false, 0, 0, 0, 1, true)
    const image = canvas.toDataURL()
    select(oldID)
    paint.color.copy(oldColor)
    activated = oldActive
    lift = oldLift
    renderer.setDrawingBufferSize(size.x, size.y, ratio)
    Object.assign(camera, { left, right, top, bottom })
    camera.updateProjectionMatrix()
    previousPose = ''
    return image
  }
  const home = -0.83
  let scale = 1
  let middle = 0.46
  function layout(
    ratio: number,
    driving: boolean,
    studio: boolean,
    garage?: { top: number; bottom: number },
  ) {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!width || !height) return
    scale = Math.min(width / 5.95, height / 6.3)
    middle = driving ? 0.59 : 0.461
    // Reserve space for a raised ladder above and the platform below the toy.
    if (garage && garage.bottom > garage.top) {
      const above = 2.1,
        below = 2.2
      scale = Math.min(scale, (garage.bottom - garage.top) / (above + below))
      const center = Math.max(
        garage.top + above * scale,
        Math.min(middle * height, garage.bottom - below * scale),
      )
      middle = center / height
      document.documentElement.style.setProperty(
        '--garage-platform',
        center + 1.3 * scale + 'px',
      )
    }
    if (driving) scale *= 0.46
    if (studio) {
      scale = Math.min(scale, height / (height < 440 ? 9.5 : 7.35))
      middle = height < 440 ? 0.54 : 0.5
    }
    const w = width / scale
    const h = height / scale
    Object.assign(camera, {
      left: -w / 2,
      right: w / 2,
      top: h / 2,
      bottom: -h / 2,
    })
    camera.updateProjectionMatrix()
    const size = renderer.getSize(new THREE.Vector2())
    if (
      size.x !== width ||
      size.y !== height ||
      renderer.getPixelRatio() !== ratio
    ) {
      renderer.setDrawingBufferSize(width, height, ratio)
    }
    previousPose = ''
    document.documentElement.style.setProperty('--unit', scale + 'px')
  }
  const ray = new THREE.Raycaster()
  function part(x: number, y: number) {
    ray.setFromCamera(
      new THREE.Vector2(
        (x / canvas.clientWidth) * 2 - 1,
        1 - (y / canvas.clientHeight) * 2,
      ),
      camera,
    )
    const hit = ray.intersectObject(group).find(({ object }) => {
      for (let node: THREE.Object3D | null = object; node; node = node.parent)
        if (!node.visible) return false
      return true
    })
    return hit ? hit.object.name || 'body' : ''
  }
  function project(point: THREE.Vector3) {
    const position = group.localToWorld(point.clone()).project(camera)
    return {
      x: ((position.x + 1) * canvas.clientWidth) / 2,
      y: ((1 - position.y) * canvas.clientHeight) / 2,
    }
  }
  // Static views only need a fresh WebGL frame when the toy changes or blinks.
  let previousPose = ''
  function render(
    angle: number,
    lights: boolean,
    bounce: number,
    spin: number,
    lane: number,
    time: number,
    preview = false,
  ) {
    const dt = Math.min(0.05, Math.max(0, time - lastTime))
    lastTime = time
    const direction = activated ? 1 : -1
    lift = Math.min(1, Math.max(0, lift + direction * dt * 1.65))
    const blink = time % 4.6 < 0.12
    const pose = [
      angle.toFixed(4),
      lights,
      bounce,
      spin,
      lane,
      blink,
      activated,
      activated && [9, 12, 15].includes(selected) ? time : 0,
      lift,
      paint.color.getHex(),
    ].join(',')
    if (panels.visible) {
      if (time - lastPanelFrame < 1 / 30 && previousPose) return
      animatePanels(Math.min(0.1, time - lastPanelFrame), time)
      lastPanelFrame = time
    } else if (!preview && pose === previousPose) return
    previousPose = pose
    group.rotation.y = angle
    group.position.z = 0
    group.position.x = lane / scale
    group.position.y = preview
      ? -1.46
      : ((0.5 - middle) * canvas.clientHeight) / scale / 0.967 - 1.31
    const long = [6, 7, 9, 10, 12, 13, 14, 18, 20].includes(selected)
    let size = long ? 0.87 : 1
    if (selected === 1 || selected === 7 || selected === 13)
      size -= lift * 0.175
    if (selected === 11 || selected === 16 || selected === 20)
      size -= lift * 0.14
    group.scale.setScalar(size)
    group.position.y -= (1 - size) * (preview ? 0.55 : 1.31)
    updateEquipment(selected, lift, time, spin, lights, dt)
    ladder.rotation.x = -0.09 - lift * 0.41
    beacons.emissive.set(activated || lights ? '#ff5050' : '#000000')
    amber.emissive.set(selected === 5 && activated ? '#ffab32' : '#000000')
    body.position.y = bounce
    for (const wheel of wheels) wheel.rotation.x = spin
    for (const eye of eyes) eye.scale.y = blink ? 0.029 : 0.131
    for (const lamp of lamps) lamp.visible = lights
    bulb.emissive.set(lights ? '#fff081' : '#000000')
    renderer.render(scene, camera)
  }

  // Render the same articulated toy in world coordinates for the road-building game.
  const siteCamera = camera.clone()
  function renderAtSite(
    x: number,
    z: number,
    angle: number,
    amount: number,
    spin: number,
    dt: number,
    time: number,
    unit: number,
    reach = siteReach,
  ) {
    const w = canvas.clientWidth / unit,
      h = canvas.clientHeight / unit
    Object.assign(siteCamera, {
      left: -w / 2,
      right: w / 2,
      top: h * 0.655,
      bottom: -h * 0.345,
    })
    siteCamera.updateProjectionMatrix()
    group.position.set(x, 0.08, z)
    group.rotation.y = angle
    group.scale.setScalar(0.91)
    body.position.y = 0
    for (const wheel of wheels) wheel.rotation.x = spin
    for (const eye of eyes) eye.scale.y = time % 4.6 < 0.12 ? 0.029 : 0.131
    for (const lamp of lamps) lamp.visible = false
    bulb.emissive.set(0)
    amber.emissive.set(0)
    beacons.emissive.set(0)
    updateEquipment(selected, amount, time, spin, false, dt, reach)
    previousPose = ''
    renderer.render(scene, siteCamera)
  }
  function raceModel(id: number, color: string) {
    select(id)
    paint.color.set(color)
    updateEquipment(id, 0, 0, 0, false, 0)
    ladder.rotation.x = -0.09
    body.position.y = 0
    for (const lamp of lamps) lamp.visible = false
    for (const eye of eyes) eye.scale.y = 0.131
    const model = group.clone()
    model.position.set(0, 0, 0)
    model.rotation.set(0, 0, 0)
    model.scale.setScalar(
      [6, 7, 9, 10, 12, 13, 14, 18].includes(id) ? 0.79 : 0.89,
    )
    const clonedBody = model.children[group.children.indexOf(body)]
    const tires = wheels.map(
      (wheel) => model.children[group.children.indexOf(wheel)],
    )
    return {
      model,
      equipment: clonedBody.children[body.children.indexOf(equipment[id])],
      roll(distance: number) {
        for (const tire of tires) tire.rotation.x = distance * 2
      },
    }
  }
  function parkedTruck() {
    select(11)
    updateEquipment(11, 0, 0, 0, false, 0)
    const truck = group.clone()
    truck.traverse((item) => {
      if (item instanceof THREE.Mesh && item.material === paint)
        item.material = surface('#279aff')
    })
    truck.scale.setScalar(0.91)
    truck.rotation.y = -Math.PI / 2
    truck.position.set(-4.1, 0.08, 0)
    return truck
  }
  return {
    scene,
    renderer,
    raceModel,
    renderAtSite,
    parkedTruck,
    select,
    assemble,
    explore,
    togglePanel,
    decorate,
    feature,
    thumbnail,
    layout,
    render,
    part,
    project,
    paint,
    home,
    get unit() {
      return scale
    },
  }
}
