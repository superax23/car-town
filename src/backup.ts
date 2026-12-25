import { cityTasks, outcomes, rescueTasks } from './cityResults'
import { measures } from './condition'
import { fleet, colorKey, finishes, palette } from './fleet'
import { paints } from './house'
import { reminders } from './playTime'
import { completedHouse, prefix, replaceSave, storage } from './progress'

// Legacy car settings share the browser origin with other apps. Never enumerate
// localStorage or accept arbitrary keys, even with the car-town prefix.
const rules = new Map<string, (value: string) => boolean>()
const oneOf = (options: readonly string[]) => (value: string) =>
  options.includes(value)
const validIndex = (options: readonly unknown[]) => (value: string) =>
  /^(0|[1-9]\d*)$/.test(value) && Number(value) < options.length

export const practiceGroups = new Map<string, string[]>()
function skill(group: string, id: string) {
  const key = prefix + 'practice:' + id
  rules.set(key, oneOf(['solo', 'help', 'visual']))
  if (!practiceGroups.has(group)) practiceGroups.set(group, [])
  practiceGroups.get(group)!.push(key)
}

rules.set('vehicle', oneOf(fleet.map((car) => car.name)))
rules.set('muted', oneOf(['yes', 'no']))
rules.set('vehicleLanguage', oneOf(['zh', 'en']))
for (const setting of reminders) {
  rules.set(setting.key, oneOf(setting.options.map(String)))
}
fleet.forEach((_, id) => {
  rules.set(colorKey(id), oneOf(palette))
  for (const [part, options] of Object.entries(finishes)) {
    rules.set('toy-' + id + '-' + part, validIndex(options))
  }
  for (const measure of Object.keys(measures)) {
    rules.set('town-' + id + '-' + measure, (value) =>
      /^(0|[1-9]\d?|100)$/.test(value),
    )
  }
  rules.set(prefix + 'vehicle:' + id, oneOf(['seen']))
  rules.set(prefix + 'english:review:' + id, oneOf(['solo', 'review']))
  for (let i = 0; i < 4; i++) skill('汽车回家', 'match:' + i + ':' + id)
  for (let i = 0; i < 2; i++) skill('听一听', 'listen:' + i + ':' + id)
  skill('英语车名', 'english:0:' + id)
})
rules.set(prefix + 'english:pair', (value) => {
  const [date, first, second, extra] = value.split('|')
  return (
    extra === undefined &&
    new Date(date).toDateString() === date &&
    date !== 'Invalid Date' &&
    first !== second &&
    validIndex(fleet)(first) &&
    validIndex(fleet)(second)
  )
})
rules.set('toy-island-home-colors', (value) => {
  const colors = value.split(',')
  return colors.length === 3 && colors.every(oneOf(paints))
})
rules.set(prefix + 'house', (value) => !!completedHouse(value))
rules.set(prefix + 'bridge', oneOf(['0', '1', '2']))
rules.set(prefix + 'road', oneOf(['open']))
for (const kind of ['house', 'road']) {
  for (const step of ['0', '1', '2', '3', '4', '5:0', '5:1', '5:2']) {
    skill('建筑工地', kind + ':' + step)
  }
}
skill('建筑工地', 'road:6')
for (const step of ['pillar', 'deck', 'lift', '5', '6'])
  skill('建筑工地', 'bridge:' + step)
rules.set(prefix + 'result:city', oneOf(cityTasks))
rules.set(prefix + 'result:rescue', oneOf(rescueTasks))
for (const task of [...cityTasks, ...rescueTasks]) {
  rules.set(prefix + 'result:' + task, validIndex(outcomes[task]))
}

export function downloadSave() {
  const data: Record<string, string> = {}
  for (const [key, valid] of rules) {
    const value = storage.getItem(key)
    if (value !== null && value.length <= 512 && valid(value)) data[key] = value
  }
  const savedAt = new Date().toISOString()
  const json = JSON.stringify(
    {
      app: 'car-town',
      version: 1,
      savedAt,
      count: Object.keys(data).length,
      data,
    },
    null,
    2,
  )
  const url = URL.createObjectURL(
    new Blob([json], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download =
    'car-town-' + savedAt.slice(0, 19).replace(/:/g, '-') + '.json'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60000)
}

export async function readSave(file: File) {
  if (file.size > 256 * 1024)
    throw new Error('文件太大，请选择汽车小镇导出的 JSON 文件。')
  let save
  try {
    save = JSON.parse(await file.text())
  } catch {
    throw new Error('文件无法读取，请选择完整的 JSON 存档。')
  }
  if (save?.app !== 'car-town') throw new Error('请选择汽车小镇导出的存档。')
  if (save.version !== 1) throw new Error('当前游戏不支持这个存档版本。')
  const { data, savedAt, count } = save
  if (
    typeof savedAt !== 'string' ||
    !Number.isFinite(Date.parse(savedAt)) ||
    new Date(savedAt).toISOString() !== savedAt ||
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    Object.keys(data).length !== count ||
    !Object.prototype.hasOwnProperty.call(data, 'vehicle') ||
    Object.entries(data).some(
      ([key, value]) =>
        typeof value !== 'string' ||
        value.length > 512 ||
        !rules.get(key)?.(value),
    )
  ) {
    throw new Error('存档内容不完整或有误，未更改当前进度。')
  }
  return {
    date: new Date(savedAt).toLocaleString('zh-CN'),
    vehicle: data.vehicle as string,
    restore: () => replaceSave([...rules.keys()], data),
  }
}
