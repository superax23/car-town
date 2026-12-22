import type { CityKit } from './cityWorld'
import type { Group } from 'three'

export type DestinationArt =
  | 'bus'
  | 'fire'
  | 'hospital'
  | 'parcel'
  | 'bin'
  | 'water'
  | 'repair'
  | 'home'
  | 'parking'
  | 'park'
  | 'school'
  | 'taxi'
  | 'shop'
  | number

const landmarks: Record<string, DestinationArt> = {
  公交站: 'bus',
  上客点: 'taxi',
  医院: 'hospital',
  动物医院: 'hospital',
  幼儿园: 'school',
  超市: 'shop',
  游乐园: 'park',
  花园路: 'water',
  彩虹小区: 'parcel',
  垃圾收集点: 'bin',
  回收站: 'bin',
  临时停车带: 'repair',
  维修厂: 'repair',
  停车场: 'parking',
  消防站: 'home',
}

export function buildDestination(
  root: Group,
  { part, person }: CityKit,
  place: string,
  art: DestinationArt = landmarks[place] ?? 'home',
) {
  root.clear()
  const white = 0xfff8dd,
    ink = 0x223856,
    blue = 0x279fe6,
    red = 0xff493b,
    gold = 0xffb122,
    green = 0x20b784
  function box(
    color: number,
    x: number,
    y: number,
    w: number,
    h: number,
    z = 0,
  ) {
    return part(root, 'round', color, x, y, z, w, h, 0.34)
  }
  function oval(
    color: number,
    x: number,
    y: number,
    w: number,
    h: number,
    z = 0,
  ) {
    return part(root, 'ball', color, x, y, z, w, h, 0.45)
  }
  if (typeof art === 'number') {
    const { actor } = person(art, true)
    root.add(actor)
    const scale = art === 0 ? 3 : 3.45
    actor.scale.setScalar(scale)
    actor.position.y = -(art === 0 ? 1.34 : 1.14) * scale
    return
  }
  switch (art) {
    case 'bus':
    case 'taxi':
      for (const side of [-1, 1]) box(ink, side, -1.3, 0.66, 0.82)
      box(art === 'bus' ? green : gold, 0, 0, 3.65, 2.85)
      box(ink, 0, 0.42, 3.14, 1.44, 0.32)
      box(blue, 0, 0.42, 2.86, 1.15, 0.52)
      for (const side of [-1, 1])
        oval(white, side * 1.12, -0.85, 0.55, 0.55, 0.35)
      box(white, 0, 1.43, 1.48, 0.48, 0.25)
      break
    case 'fire':
      oval(red, 0, -0.44, 3.39, 3.11)
      part(root, 'roof', red, 0.32, 0.95, 0, 2.32, 2.74, 1.1).rotation.z = -0.25
      oval(0xff811e, -0.96, 0.13, 1.41, 2.49, 0.25).rotation.z = 0.37
      oval(gold, 0, -0.83, 1.97, 2.08, 0.5)
      oval(white, 0, -1.23, 0.86, 1, 0.73)
      break
    case 'hospital':
      box(white, 0, 0, 3.46, 3.46)
      box(red, 0, 0, 1, 2.72, 0.28)
      box(red, 0, 0, 2.72, 1, 0.3)
      break
    case 'parcel':
      box(0xe98839, 0, -0.33, 3.54, 2.66)
      box(0xffbd58, 0, 1.02, 3.56, 1, 0.01)
      box(white, 0, 0.48, 0.65, 2.12, 0.3)
      box(white, 0.96, -0.88, 0.83, 0.48, 0.3)
      break
    case 'bin':
      box(green, 0, -0.37, 2.85, 3.05)
      box(white, 0, 1.16, 3.44, 0.43, 0.22)
      box(green, 0, 1.57, 1.34, 0.58)
      for (const x of [-0.72, 0, 0.72]) box(white, x, -0.34, 0.23, 1.86, 0.24)
      break
    case 'water':
      oval(blue, 0, -0.52, 3, 3)
      part(root, 'roof', blue, 0, 0.94, 0, 2.45, 2.69, 1.4)
      oval(white, -0.73, -0.76, 0.37, 0.87, 0.26).rotation.z = 0.4
      break
    case 'repair':
      oval(ink, 0, 0, 4.1, 4.1)
      oval(white, 0, 0, 2.72, 2.72, 0.36)
      oval(blue, 0, 0, 1.76, 1.76, 0.62)
      oval(gold, 0, 0, 0.68, 0.68, 0.89)
      break
    case 'parking':
      box(blue, 0, 0, 3.63, 3.63)
      box(white, -0.74, 0, 0.54, 2.78, 0.25)
      oval(white, 0.1, 0.54, 2.1, 1.76, 0.25)
      oval(blue, 0.12, 0.54, 1, 0.76, 0.53)
      break
    case 'park':
      part(root, 'ring', white, 0, 0, 0, 1.57, 1.57, 1.57)
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3
        box(white, 0, 0, 0.12, 3.1).rotation.z = a
        oval(
          [red, gold, green][i % 3],
          -Math.sin(a) * 1.57,
          Math.cos(a) * 1.57,
          0.88,
          0.88,
          0.24,
        )
      }
      oval(gold, 0, 0, 0.92, 0.92, 0.25)
      break
    case 'shop':
      box(white, 0, -0.42, 3.39, 2.53)
      box(blue, 0, -0.64, 2.7, 1.56, 0.25)
      for (let i = -2; i <= 2; i++)
        box(i % 2 ? white : red, i * 0.73, 0.88, 0.75, 1.31, 0.5)
      break
    case 'school':
    case 'home':
      box(white, 0, -0.51, 3.18, 2.48)
      box(blue, 0, -0.99, 0.92, 1.49, 0.23)
      for (const side of [-1, 1])
        box(red, side * 0.91, 1.05, 2.65, 0.63, 0.32).rotation.z = -side * 0.6
      if (art === 'school') oval(gold, 0, 0.61, 0.89, 0.89, 0.55)
  }
}
