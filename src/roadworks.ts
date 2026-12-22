import { createHouse, panelShift, panelX } from './house'
import type { FreePose } from './freePlay'
import { siteReach } from './equipment'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { createCar } from './car'

const clamp = (n: number) => Math.min(1, Math.max(0, n))
function ease(n: number) {
  const x = clamp(n)
  return x * x * (3 - 2 * x)
}

// A single diorama, reconstructed from the job number and its fractional progress.
export function roadworks(car: ReturnType<typeof createCar>) {
  const root = new THREE.Group()
  car.scene.add(root)
  const house = createHouse()
  root.add(house.root)
  const truck = car.parkedTruck()
  root.add(truck)
  const materials = new Map<string, THREE.MeshStandardMaterial>()
  function mesh(
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) {
    if (!materials.has(color))
      materials.set(
        color,
        new THREE.MeshStandardMaterial({ color, roughness: 0.72 }),
      )
    const obj = new THREE.Mesh(geometry, materials.get(color))
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  function block(
    parent: THREE.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.04,
  ) {
    return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, r), color, x, y, z)
  }
  const dirt = '#cf8745',
    sand = '#ffc268',
    ivory = '#fff5ce',
    dark = '#344964',
    orange = '#ff6736'
  const ball = new THREE.SphereGeometry(1, 16, 10)
  function mound(x: number, y: number, z: number) {
    const pile = new THREE.Group()
    root.add(pile)
    pile.position.set(x, y, z)
    for (let i = -1; i <= 1; i++) {
      mesh(
        pile,
        ball,
        i === 0 ? '#d68a3f' : '#e09647',
        i * 0.66,
        0.05,
        0,
      ).scale.set(0.84, i === 0 ? 1.02 : 0.56, 0.98)
    }
    for (let i = 0; i < 13; i++) {
      const dx = Math.sin(i * 43) * 1.14
      const height = 0.16 + (i % 4) * 0.115
      mesh(
        pile,
        ball,
        i % 2 ? sand : '#ae672f',
        dx,
        height,
        0.92 - height * 0.51,
      ).scale.set(0.094, 0.071, 0.065)
    }
    return pile
  }
  const heap = mound(0, 0.08, 0)
  const load = mound(0, 2.14, 0)
  const piles = [3.75, 0, -3.75].map((x) => mound(x, 0.08, 0))
  const stone = new THREE.DodecahedronGeometry(0.105, 0)
  const gravel = Array.from({ length: 32 }, (_, i) =>
    mesh(root, stone, i % 2 ? sand : dirt, 0, 0, 0),
  )
  const shadowTexture = document.createElement('canvas')
  shadowTexture.width = shadowTexture.height = 96
  const brush = shadowTexture.getContext('2d')!
  const shade = brush.createRadialGradient(48, 48, 0, 48, 48, 48)
  shade.addColorStop(0, '#45241ccb')
  shade.addColorStop(0.67, '#45241c5e')
  shade.addColorStop(1, '#45241c00')
  brush.fillStyle = shade
  brush.fillRect(0, 0, 96, 96)
  function shadow(x: number) {
    const patch = new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 3.7),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(shadowTexture),
        transparent: true,
        depthWrite: false,
      }),
    )
    patch.rotation.x = -Math.PI / 2
    patch.position.set(x, 0.09, 0)
    root.add(patch)
    return patch
  }
  const parkedShade = shadow(-4.1),
    activeShade = shadow(0)
  // Layer the road bed, compacted stone and paving strips from back to front.
  block(root, sand, 0, -0.29, 16, 120, 0.36, 41)
  block(root, '#ebaa60', 0, -0.105, 0, 60, 0.17, 4.9)
  const surface = block(root, '#667b94', 0, 0.018, 0, 1, 0.104, 4.36)
  const flat = block(root, '#d69552', 0, 0, 0, 1, 0.066, 4.36)
  const curbs = [-1, 1].map((side) =>
    block(root, '#d8d9cf', 0, 0.04, side * 2.33, 1, 0.17, 0.37),
  )
  const sections = [flat, ...curbs, surface].map((source, i) => {
    const group = new THREE.Group()
    root.add(group)
    for (let tile = -16; tile <= 16; tile++) {
      const piece = source.clone()
      piece.scale.x = 0.51
      piece.position.x = tile / 2
      group.add(piece)
    }
    return { group, stage: [2, 3, 3, 4][i] }
  })
  const markings = new THREE.Group()
  root.add(markings)
  for (let i = -14; i <= 14; i++)
    block(markings, ivory, i * 1.42, 0.078, 0, 0.75, 0.013, 0.115)
  for (const side of [-1, 1]) {
    block(markings, ivory, 0, 0.077, side * 1.96, 48, 0.012, 0.085)
    for (let i = -12; i <= 12; i++)
      block(markings, orange, i * 1.6, 0.13, side * 2.33, 0.72, 0.04, 0.38)
  }
  for (const x of [-11, -8, -6, -3, 3, 6, 8, 11]) {
    const z = -3.42
    block(root, dark, x, 0.14, z, 0.115, 1.46, 0.13)
    block(root, ivory, x, 0.77, z, 1.99, 0.48, 0.14)
    for (let i = -2; i <= 2; i++)
      block(
        root,
        orange,
        x + i * 0.39,
        0.77,
        z + 0.085,
        0.19,
        0.46,
        0.038,
        0.014,
      ).rotation.z = -0.42
  }
  for (const x of [-6.7, -5.6, 5.6, 6.7]) {
    const z = 4.55
    block(root, dark, x, -0.014, z, 0.69, 0.16, 0.68)
    mesh(
      root,
      new THREE.CylinderGeometry(0.065, 0.29, 0.8, 20),
      orange,
      x,
      0.433,
      z,
    )
    mesh(
      root,
      new THREE.CylinderGeometry(0.15, 0.206, 0.17, 20),
      ivory,
      x,
      0.457,
      z,
    )
  }
  // The crane, sign and posts share a roadside position clear of the parked car.
  const signX = -4.3
  const signs = new THREE.Group()
  signs.position.x = signX
  root.add(signs)
  for (const x of [-0.95, 0.95]) {
    block(signs, dark, x, 1.23, -2.86, 0.158, 2.6, 0.16)
    block(signs, orange, x, 0.12, -2.86, 0.51, 0.44, 0.5)
  }
  const sign = new THREE.Group()
  root.add(sign)
  block(sign, ivory, 0, 0, 0, 2.62, 1.21, 0.24, 0.12)
  block(sign, '#159985', 0, 0, 0.075, 2.48, 1.08, 0.21, 0.1)
  const starPath = new THREE.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.24 : 0.46
    starPath.lineTo(
      r * Math.sin((i * Math.PI) / 5),
      r * Math.cos((i * Math.PI) / 5),
    )
  }
  starPath.closePath()
  const starShape = new THREE.ExtrudeGeometry(starPath, {
    depth: 0.085,
    bevelThickness: 0.025,
    bevelSize: 0.03,
    bevelSegments: 2,
  })
  for (let i = -1; i <= 1; i++)
    mesh(sign, starShape, '#ffcb19', i * 0.79, 0, 0.2).scale.setScalar(0.86)
  const prizes = [1.61, -1.61, -4.83].map((x) =>
    mesh(root, starShape, '#ffbf09', x, 1, 1.85),
  )
  const rope = block(root, dark, 0, 0, 0, 0.04, 1, 0.04)
  const stream = block(root, '#c7cbcf', 0, 0, 0, 0.22, 1, 0.25)
  const dust = Array.from({ length: 14 }, () =>
    mesh(root, ball, '#ffdf99', 0, 0, 0),
  )
  const dustColors = [sand, dirt, '#ddad69']
  for (let i = 0; i < 52; i++) {
    const x = ((i * 2.333) % 17) - 8.5
    const z =
      i % 2 === 0 ? 2.7 + ((i * 1.43) % 6) : -2.75 - ((i * 1.618) % 0.93)
    mesh(root, ball, dustColors[i % 3], x, -0.095, z).scale.set(
      0.03 + (i % 5) * 0.032,
      0.04,
      0.094,
    )
  }
  function strip(obj: THREE.Mesh, extent: number) {
    obj.visible = extent > 0
    obj.scale.x = Math.max(0.001, extent * 16)
    obj.position.x = 8 - extent * 8
    if (extent >= 1) {
      obj.scale.x = 50
      obj.position.x = 0
    }
  }
  function draw(
    job: number,
    completed: number,
    t: number,
    dt: number,
    time: number,
    free?: FreePose,
    build?: number,
  ) {
    house.root.visible = build !== undefined
    if (build !== undefined) house.draw(build, completed, ease(t))
    let reach = siteReach
    const count = completed + t
    const fraction = free ? 0 : count / 3
    const wave = Math.sin(Math.PI * t)
    const segment = 3.75 - completed * 3.75
    const scoop = free?.lift ?? ease((t - 0.12) * 3) - ease((t - 0.75) * 4)
    let x = 0,
      z = 0,
      angle = -Math.PI / 2,
      action = wave
    truck.visible = parkedShade.visible = job === 0
    heap.visible = job === 0 && count < 3
    heap.scale.setScalar(1.14 - (free?.loads ?? count) * 0.3)
    heap.position.z = 0.38
    const fill = free
      ? job === 0
        ? free.loads
        : free.drop < 0
          ? 3 * (1 - free.lift)
          : 0
      : job === 0
        ? completed + ease((t - 0.54) * 5)
        : 3 - completed - ease((t - 0.33) * 3)
    load.visible = job < 2 && fill > 0
    load.scale.set(0.47, 0.274 * fill, 0.65)
    load.position.set(-3.42, 2.08, 0)
    for (const [i, pile] of piles.entries()) {
      pile.position.x = 3.75 - i * 3.75
      if (free && job === 1) pile.position.x = 4.8 - 8.1 * free.drop
      if (free && job === 2) {
        pile.visible = !free.worked.has(Math.round(pile.position.x * 2))
        pile.scale.set(1.19, 1, 1.24)
        continue
      }
      const amount =
        free && job === 1
          ? Number(i === 0 && free.drop >= 0)
          : job === 1
            ? ease((count - i - 0.36) * 3)
            : job === 2
              ? 1 - ease(fraction * 3 - i)
              : 0
      pile.visible = amount > 0
      pile.scale.set(1.19, amount, 1.24)
    }
    const pushed = job === 2 ? fraction : job > 2 ? 1 : 0
    strip(flat, pushed)
    strip(surface, job === 4 ? fraction : job > 4 ? 1 : 0)
    for (const curb of curbs)
      strip(curb, job === 3 ? fraction : job > 3 ? 1 : 0)
    for (const { group, stage } of sections) {
      group.visible = !!free && job === stage
      if (free && group.visible)
        group.children.forEach(
          (piece, i) => (piece.visible = free.worked.has(i - 16)),
        )
    }
    markings.visible = job >= 5
    stream.visible = job === 3 && (free ? free.lift > 0.1 : t > 0)
    signs.visible = sign.visible = job >= 5
    sign.position.set(signX, 2.75, -2.86)
    rope.visible = job === 5
    for (const [i, prize] of prizes.entries()) {
      prize.visible = job === 6 && count < i + 0.74
      prize.position.y = 1.4 + 0.17 * Math.sin(time * 3 + i)
      prize.rotation.y = time * 2
    }
    if (job === 0) {
      // Lift a scoop, travel to the waiting truck and tip the bucket over its bed.
      x = 3.05 - 3.07 * (ease((t - 0.26) * 3) - ease((t - 0.69) * 3.25))
      if (free) x = 3.05 - 3.07 * free.travel
      z = -0.52
      action = scoop
    } else if (job === 1) {
      x = segment - 1.52 + (completed === 0 ? 2.85 : 3.75) * (1 - ease(t * 3.5))
      action = ease((t - 0.25) * 3.8) - ease((t - 0.69) * 3.4)
      if (free) {
        x = 2.6 - 8.1 * free.travel
        action = free.lift
      }
      load.position.set(x + 0.82 + action * 0.48, 2.08 + action * 0.33, -0.25)
      load.scale.y *= 1 - action
    } else if (job === 2 || job === 4) {
      x = 5.32 - 10.35 * fraction
      if (free) x = 5.32 - 10.35 * free.travel
      action = free?.lift ?? (job === 2 ? 0.16 : 1)
    } else if (job === 3) {
      x = 4.65 - 9.3 * (free?.travel ?? fraction)
      action = free?.lift ?? 1
      stream.position.set(x + 1.84, 0.8, 1.12)
      stream.scale.y = 2.89
      stream.rotation.x = -0.97
    } else if (job === 5) {
      const raised = free?.lift ?? ease(count) - 0.19 * ease(count - 2)
      const moved = free?.travel ?? ease(count - 1)
      action = raised
      const tilt = 0.335 + raised * 0.295
      const offset = -1.38 + Math.cos(tilt) * siteReach
      const hookX = (0.36 * Math.cos(angle) + offset * Math.sin(angle)) * 0.91
      x = 1.72 * (1 - moved) + signX * moved - hookX
      const hookZ = (-0.36 * Math.sin(angle) + offset * Math.cos(angle)) * 0.91
      z = -0.25 * (1 - moved) - (2.86 + hookZ) * moved
      if (free) {
        x = 4.7 - 8 * free.travel
        z = 0
        signs.visible = false
      }
      const hookY =
        0.08 +
        0.91 *
          (2.49 + Math.sin(tilt) * siteReach - 1.29 * (0.52 + raised * 0.36))
      sign.position.set(
        x + hookX,
        free
          ? 0.63 + 2.45 * free.lift
          : 0.63 + 2.45 * ease(count) - 0.33 * ease(count - 2),
        z + hookZ,
      )
      rope.position.set(
        sign.position.x,
        (hookY + sign.position.y + 0.55) / 2,
        z + hookZ,
      )
      rope.scale.y = Math.max(0.05, hookY - sign.position.y - 0.55)
    } else if (job >= 6) {
      x = job === 6 ? 4.83 - 9.66 * fraction : 0
      action = 0
    }
    if (build !== undefined) {
      for (const pile of piles) pile.visible = false
      flat.visible =
        surface.visible =
        markings.visible =
        signs.visible =
        sign.visible =
          false
      for (const curb of curbs) curb.visible = false
      for (const prize of prizes) prize.visible = false
      if (build === 1) {
        x = -4.1 + 9.1 * ease(count / 3)
        angle = Math.PI / 2
        action = ease(count - 2)
        load.position.set(x - 0.85, 2.08, 0)
        load.scale.y = 0.82 * (1 - action)
        load.visible = action < 1
      } else if (build === 2) {
        x = 2.775 - 5.55 * fraction - 1.84
        stream.position.x = x + 1.84
      } else if (build === 3 || build === 4) {
        // Extend the telescoping boom so the hook stays over the current piece.
        const drop = ease(t)
        x = 3.8
        z = 1.35 * (1 - drop) - 0.36 * 0.91
        const target = -1.9 + panelX(build, completed) + panelShift * (1 - drop)
        action = (build === 3 ? 0.36 : 0.94) - 0.25 * drop
        const tilt = 0.335 + action * 0.295
        reach = ((x - target) / 0.91 + 1.38) / Math.cos(tilt)
        const hook =
          0.08 +
          0.91 * (2.49 + Math.sin(tilt) * reach - 1.29 * (0.52 + action * 0.36))
        const top =
          (build === 3 ? 2.51 : 2.91 + completed * 0.38) + 0.94 * (1 - drop)
        rope.visible = true
        rope.position.set(target, (hook + top) / 2, z + 0.36 * 0.91)
        rope.scale.y = Math.max(0.01, hook - top)
      } else if (build >= 5) {
        x = 3.96
        action = 0
      }
    }
    for (const [i, grain] of gravel.entries()) {
      grain.visible = false
      if (job === 0 && (free ? free.carrying : t > 0.16 && t < 0.72)) {
        const drop = free ? 0 : ease((t - 0.56) * 7)
        grain.position.set(
          x - 2.49 - drop * 0.87 + Math.sin(i * 34) * 0.33,
          0.74 +
            (free ? 1.85 : 1.42) * scoop +
            drop * (0.08 + completed * 0.22) +
            0.22 * Math.sin(i * 77),
          0.96 - drop + Math.sin(i * 3) * 0.25,
        )
        grain.visible = true
      }
      if (job === 1 && build === undefined && t > 0.4 && t < 0.88) {
        const fall = (t * 3 + i * 0.071) % 1
        grain.position.set(
          x + 1.76 + fall * 0.48 + Math.sin(i) * 0.24,
          2.13 - fall * 1.68,
          -0.22 + Math.cos(i) * 0.34,
        )
        grain.visible = true
      }
    }
    for (const [i, puff] of dust.entries()) {
      puff.visible = t > 0 && [1, 2, 4, 6].includes(job)
      const phase = (time * 1.5 + i * 0.161) % 1
      puff.position.set(
        x + 1.4 + phase * 1.28,
        0.14 + phase * 0.52,
        Math.sin(i * 87),
      )
      puff.scale.setScalar(0.185 * (1 - phase) * wave)
    }
    activeShade.position.set(x, 0.09, z)
    car.renderAtSite(
      x,
      z,
      angle,
      action,
      -x * 2,
      dt,
      time,
      Math.min(
        innerWidth / 15.7,
        innerHeight / (job === 5 ? 12.8 : 9.4),
      ),
      reach,
    )
  }
  return { draw, root, house }
}
