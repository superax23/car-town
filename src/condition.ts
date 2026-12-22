import { storage } from './progress'
import { actionArt } from './actionArt'
export const measures = {
  fuel: '油量',
  charge: '电量',
  wash: '清洁度',
  tire: '轮胎',
}
export type Measure = keyof typeof measures
export function levelOf(id: number, key: Measure) {
  const saved = storage.getItem(`town-${id}-${key}`)
  if (saved !== null && Number.isFinite(+saved))
    return Math.max(0, Math.min(100, +saved))
  return { fuel: 36, charge: 24, wash: 75, tire: 85 }[key]
}
export function setLevel(id: number, key: Measure, value: number) {
  storage.setItem(
    `town-${id}-${key}`,
    String(Math.max(0, Math.min(100, Math.round(value)))),
  )
}
// The bulldozer and excavator run on tracks.
export function hasTires(id: number) {
  return id !== 10 && id !== 13
}
export const electricTaxi = 5
export function energyOf(id: number) {
  return id === electricTaxi || id === 6 || id === 19 ? 'charge' : 'fuel'
}
function applies(id: number, key: Measure) {
  if (key === 'fuel' || key === 'charge') return key === energyOf(id)
  return key !== 'tire' || hasTires(id)
}
export function travel(id: number, dirty: boolean) {
  for (const key of ['fuel', 'charge', 'wash', 'tire'] as const) {
    if (!applies(id, key)) continue
    const cost = { fuel: 3, charge: 2, wash: dirty ? 18 : 2, tire: 1 }
    setLevel(id, key, levelOf(id, key) - cost[key])
  }
}
export function dashboard(
  ui: HTMLElement,
  id: number,
  go: (key: Measure) => void,
) {
  ui.replaceChildren()
  for (const key of Object.keys(measures) as Measure[]) {
    if (!applies(id, key)) continue
    const value = levelOf(id, key)
    const button = document.createElement('button')
    button.setAttribute('aria-label', measures[key] + ' ' + value + '%')
    button.innerHTML = `<span>${actionArt(measures[key])}${measures[key]}</span><i><b style="width:${value}%;background:${value < 25 ? '#ff9941' : '#36bf92'}"></b></i>`
    button.onclick = () => go(key)
    ui.append(button)
  }
}
