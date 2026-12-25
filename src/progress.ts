// Keep legacy preferences readable, including when storage is blocked or full.
const temporary = new Map<string, string>()
export const storage = {
  getItem(key: string) {
    if (temporary.has(key)) return temporary.get(key)!
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  },
  setItem(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
      temporary.delete(key)
    } catch {
      temporary.set(key, value)
    }
  },
}

export function hasTemporaryData() {
  return temporary.size > 0
}

// Restore only known save keys. A partial write must never trigger a reload.
export function replaceSave(keys: string[], data: Record<string, string>) {
  const previous = new Map<string, string | null>()
  const written: string[] = []
  try {
    for (const key of keys) previous.set(key, localStorage.getItem(key))
    // Keep every old value in place until its replacement can be written.
    for (const key of keys) {
      if (
        !Object.prototype.hasOwnProperty.call(data, key) ||
        previous.get(key) === data[key]
      )
        continue
      localStorage.setItem(key, data[key])
      written.push(key)
    }
    for (const [key, value] of previous) {
      if (value !== null && !Object.prototype.hasOwnProperty.call(data, key)) {
        localStorage.removeItem(key)
        written.push(key)
      }
    }
    for (const key of keys) temporary.delete(key)
  } catch (error) {
    for (const key of written.reverse()) {
      const value = previous.get(key)
      try {
        if (value == null) localStorage.removeItem(key)
        else localStorage.setItem(key, value)
      } catch {
        // Storage may have become unavailable during rollback. Preserve the
        // pre-import session for export even when the browser refuses writes.
        if (value != null && !temporary.has(key)) temporary.set(key, value)
      }
    }
    throw error
  }
}

// Separate records so two open tabs building different things cannot erase each other.
export const prefix = 'car-town:v1:'
export type House = { colors: string[]; type: number; lit: boolean }
export function completedHouse(
  raw = storage.getItem(prefix + 'house'),
): House | undefined {
  try {
    const home = JSON.parse(raw || 'null')
    if (
      home &&
      [0, 1, 2].includes(home.type) &&
      typeof home.lit === 'boolean' &&
      Array.isArray(home.colors) &&
      home.colors.length === 3 &&
      home.colors.every(
        (color: unknown) =>
          typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color),
      )
    )
      return home
  } catch {
    // A broken house record should not hide the bridge or road.
  }
}
export function saveHouse(home: House) {
  storage.setItem(prefix + 'house', JSON.stringify(home))
}
export function saveBridge(style: number) {
  storage.setItem(prefix + 'bridge', String(style))
}
export function completedBridge() {
  const style = storage.getItem(prefix + 'bridge')
  return style !== null && /^[012]$/.test(style) ? Number(style) : undefined
}
export function saveRoad() {
  storage.setItem(prefix + 'road', 'open')
}
export function roadOpen() {
  return storage.getItem(prefix + 'road') === 'open'
}
export function hasSeenVehicle(id: number) {
  return storage.getItem(prefix + 'vehicle:' + id) === 'seen'
}
export function seeVehicle(id: number) {
  const key = prefix + 'vehicle:' + id
  if (!storage.getItem(key)) storage.setItem(key, 'seen')
}
type Result = 'solo' | 'help' | 'visual'
export function practice(skill: string, result: Result) {
  storage.setItem(prefix + 'practice:' + skill, result)
}
export function hintDelay(skill: string) {
  const last = storage.getItem(prefix + 'practice:' + skill)
  if (last === 'solo') return 8000
  if (last === 'help') return 3500
  return 5000
}
