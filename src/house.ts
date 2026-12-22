import { storage, saveHouse } from './progress'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export const buildingSteps = [
  [13, '挖地基', '挖掘机来啦！把地基里的土挖出来，装进小货车。'],
  [11, '运走泥土', '开动自卸车，把泥土送到工地外。'],
  [9, '浇地基', '转动搅拌筒，把地基浇平。'],
  [7, '吊装墙板', '把三块墙板吊到地基上。'],
  [7, '搭屋顶', '给小房子盖上彩色屋顶。'],
  [0, '装饰新家', '装上门窗，再种一座小花园。'],
] as const
export const panelShift = -2.45
export function panelX(stage: number, index: number) {
  return stage === 3 ? (index - 1) * 1.62 : 0
}
export const finishes = ['安大门', '装窗户', '种花草']
export const paints = [
  '#ff5442',
  '#2c98ed',
  '#935bea',
  '#28bb90',
  '#ffba25',
  '#ff78aa',
]
const paintKey = 'toy-island-home-colors'
export function createHouse() {
  const root = new THREE.Group()
  const saved = (storage.getItem(paintKey) ?? '').split(',')
  const colors = [4, 0, 1].map((fallback, i) =>
    paints.includes(saved[i]) ? saved[i] : paints[fallback],
  )
  const materials = colors.map(
    (color) => new THREE.MeshStandardMaterial({ color }),
  )
  function repaint(i: number) {
    const next = paints[(paints.indexOf(colors[i]) + 1) % paints.length]
    colors[i] = next
    materials[i].color.set(next)
    storage.setItem(paintKey, colors.join(','))
  }
  function group() {
    const part = new THREE.Group()
    root.add(part)
    return part
  }
  const white = '#fff6db'
  function brick(
    parent: THREE.Group,
    color: string | number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const material =
      typeof color === 'number'
        ? materials[color]
        : new THREE.MeshStandardMaterial({ color })
    const item = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, d, 2, 0.07),
      material,
    )
    item.position.set(x, y, z)
    parent.add(item)
    return item
  }
  const pit = brick(root, '#a15f3d', 0, 0.01, 0, 5.65, 0.06, 3.1)
  const base = brick(root, '#dae2e6', 0, 0.13, 0, 5.55, 0.25, 3)
  const walls = [-1, 0, 1].map((i) => {
    const part = group()
    brick(part, 0, 0, 1.13, 0, 1.62, 2.26, 2.54)
    brick(part, white, 0, 2.19, 0, 1.64, 0.16, 2.65)
    part.position.x = i * 1.62
    return part
  })
  const roof = [0, 1, 2].map((i) => {
    const part = group()
    brick(part, 1, 0, 0.19, 0, 5.5 - i * 1.41, 0.4, 3.12 - i * 0.68)
    if (i === 2) {
      brick(part, '#c65639', 0.86, 0.56, 0, 0.49, 0.57, 0.55)
      brick(part, white, 0.86, 0.86, 0, 0.65, 0.15, 0.67)
    }
    return part
  })
  const door = group(),
    windows = group(),
    garden = group()
  brick(door, white, 0, 1.18, 1.3, 1.39, 1.98, 0.14)
  brick(door, 2, 0, 1.14, 1.4, 1.16, 1.82, 0.15)
  brick(door, '#ffda52', 0.38, 1.02, 1.55, 0.19, 0.19, 0.19)
  brick(door, '#95eaff', 0, 1.64, 1.51, 0.65, 0.46, 0.08)
  brick(door, white, 0, 0.17, 1.79, 1.65, 0.3, 0.54)
  const glass = new THREE.MeshStandardMaterial({ color: '#6ed5ff' })
  for (const side of [-1, 1]) {
    const x = side * 1.58
    brick(windows, white, x, 1.5, 1.32, 1.3, 1.27, 0.19)
    brick(windows, white, x, 1.5, 1.43, 1.08, 1.04, 0.08).material = glass
    brick(windows, white, x, 1.5, 1.5, 0.1, 1.05, 0.06)
    brick(windows, white, x, 1.5, 1.5, 1.12, 0.09, 0.06)
    brick(windows, 2, x, 0.84, 1.4, 1.45, 0.15, 0.37)
    brick(garden, '#78c953', side * 2, 0.1, 1.98, 2.2, 0.26, 1)
    for (let i = 0; i < 4; i++) {
      const flower = side * (1.25 + i * 0.49)
      brick(garden, '#39984c', flower, 0.36, 2, 0.09, 0.49, 0.08)
      brick(
        garden,
        paints[(i + 3 * side + 6) % 6],
        flower,
        0.64 + 0.07 * (i % 2),
        2,
        0.38,
        0.35,
        0.3,
      )
      brick(garden, white, flower, 0.65, 2.16, 0.14, 0.14, 0.07)
    }
  }
  const tower = group()
  const shop = group()
  for (const side of [-1, 1]) {
    brick(tower, 0, side * 2, 1.88, 0, 1.26, 3.76, 2.86)
    brick(tower, white, side * 2, 3.8, 0, 1.45, 0.28, 3)
    for (const x of [-0.5, 0, 0.5])
      brick(tower, 1, side * 2 + x, 4.1, 1.28, 0.36, 0.48, 0.42)
    brick(tower, '#7cdcf4', side * 2, 2.87, 1.46, 0.55, 0.88, 0.08)
  }
  for (let i = 0; i < 11; i++) {
    brick(
      shop,
      i % 2 ? white : 1,
      (i - 5) * 0.46,
      2.2,
      1.83,
      0.46,
      0.2,
      1.1,
    ).rotation.x = 0.23
    brick(shop, i % 2 ? white : 1, (i - 5) * 0.46, 1.96, 2.32, 0.46, 0.33, 0.15)
  }
  const types = ['小屋', '城堡', '商店']
  let type = 0
  function changeType() {
    type = (type + 1) % types.length
    return types[type]
  }
  let lit = false
  function light() {
    lit = !lit
    glass.color.set(lit ? '#ffce48' : '#6ed5ff')
    glass.emissive.set(lit ? '#ff9c34' : '#000000')
  }
  const order = [0, 1, 2]
  function save() {
    saveHouse({ type, lit, colors })
  }
  function reset() {
    order.splice(0, 3, 0, 1, 2)
    type = 0
    if (lit) light()
    return types[type]
  }
  function draw(stage: number, step: number, t: number) {
    const count = step + t
    tower.visible = stage >= 4 && type === 1
    shop.visible = stage >= 4 && type === 2
    root.position.set(stage < 3 ? 0 : -1.9, 0, stage === 2 ? 1.1 : 0)
    pit.scale.x = stage === 0 ? Math.max(0.001, count / 3) : 1
    base.visible = stage >= 2
    base.scale.x = stage === 2 ? Math.max(0.001, count / 3) : 1
    base.position.x = 2.775 * (1 - base.scale.x)
    for (const [i, part] of [...walls, ...roof].entries()) {
      const level = i < 3 ? 3 : 4
      const moving = stage === level && step === i % 3
      part.visible = stage > level || (stage === level && step >= i % 3)
      const y = i < 3 ? 0.25 : 2.51 + (i - 3) * 0.38
      part.position.x =
        panelX(level, i % 3) + (moving ? panelShift * (1 - t) : 0)
      part.position.y = y + (moving ? (1 - t) * 0.94 : 0)
      part.position.z = moving ? 1.35 * (1 - t) : 0
    }
    for (const [i, part] of [door, windows, garden].entries()) {
      const position = order.indexOf(i)
      part.visible = stage > 5 || (stage === 5 && count > position)
      part.scale.y =
        stage === 5 ? Math.max(0.001, Math.min(1, count - position)) : 1
    }
  }
  return {
    root,
    order,
    save,
    get lit() {
      return lit
    },
    draw,
    repaint,
    light,
    colors,
    changeType,
    reset,
  }
}
