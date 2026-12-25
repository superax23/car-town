import { prefix, storage } from './progress'

const minute = 60000
const usageKey = prefix + 'usage'
export const reminders = [
  {
    key: prefix + 'break',
    label: '连续玩多久休息',
    options: [0, 10, 15, 20, 30],
    initial: 15,
  },
  {
    key: prefix + 'daily',
    label: '每天累计提醒',
    options: [0, 15, 30, 45, 60],
    initial: 0,
  },
]
export function settingMinutes(setting: (typeof reminders)[number]) {
  const saved = storage.getItem(setting.key)
  return (
    setting.options.find((option) => String(option) === saved) ??
    setting.initial
  )
}

function dateKey(day: Date) {
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].join('-')
}

function week(now: Date) {
  return Array.from(
    { length: 7 },
    (_, i) =>
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + i - 6),
  )
}

type Usage = {
  days: Record<string, number>
  continuous: number
  lastPlay: number
  notified: string
}
function readUsage(now: number) {
  const usage: Usage = { days: {}, continuous: 0, lastPlay: 0, notified: '' }
  try {
    const saved = JSON.parse(storage.getItem(usageKey) ?? 'null')
    if (!saved) return usage
    for (const day of week(new Date(now))) {
      const key = dateKey(day)
      const ms = saved.days?.[key]
      if (Number.isSafeInteger(ms) && ms > 0 && ms <= 25 * 60 * minute)
        usage.days[key] = ms
    }
    if (saved.notified === dateKey(new Date(now)))
      usage.notified = saved.notified
    if (
      Number.isSafeInteger(saved.lastPlay) &&
      now >= saved.lastPlay &&
      now - saved.lastPlay < 5 * minute &&
      Number.isSafeInteger(saved.continuous) &&
      saved.continuous >= 0
    ) {
      usage.continuous = saved.continuous
      usage.lastPlay = saved.lastPlay
    }
  } catch {
    // Corrupted local time data must not prevent a game or backup from opening.
  }
  return usage
}

export function usageWeek() {
  const now = new Date()
  const usage = readUsage(now.getTime())
  return week(now).map((day) => ({ day, ms: usage.days[dateKey(day)] ?? 0 }))
}

// Choose a gap between the result and controls, including on short screens.
function positionNotice(notice: HTMLElement) {
  const map = !document.querySelector<HTMLElement>('#town')!.hidden
  const side = !map && innerWidth >= 1.35 * innerHeight
  notice.classList.toggle('at-side', side)
  const rect = notice.getBoundingClientRect()
  const controls = [
    ...document.querySelectorAll('main button, main [role=status], main h2'),
  ]
    .map((element) => element.getBoundingClientRect())
    .filter(
      (box) => box.width && box.left < rect.right && box.right > rect.left,
    )
  const positions = map
    ? [0.7, 0.5, 0.6, 0.32, 0.8, 0.88]
    : side
      ? [0.45, 0.56, 0.64, 0.35]
      : [0.24, 0.68, 0.4, 0.57, 0.8]
  const y = positions.find((fraction) => {
    const middle = innerHeight * fraction
    return controls.every(
      (box) =>
        box.bottom + 4 < middle - rect.height / 2 ||
        box.top - 4 > middle + rect.height / 2,
    )
  })
  notice.style.top = (y ?? 0.6) * 100 + '%'
}

function createNotice(say: (text: string) => void) {
  const notice = document.createElement('div')
  notice.id = 'rest-notice'
  notice.hidden = true
  notice.setAttribute('role', 'status')
  notice.innerHTML = `<svg aria-hidden="true" viewBox="0 0 64 50" stroke="#204662" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <path fill="#ffbd39" d="M5 39V28Q5 20 13 20L18 10Q20 6 25 6H35Q40 6 42 10L47 20Q56 20 56 30V39Z"/>
    <path fill="#acebff" d="M20 20L24 12H35L40 20Z"/>
    <g fill="#264868"><circle cx="16" cy="40" r="6"/><circle cx="45" cy="40" r="6"/></g>
    <path fill="none" d="M14 27Q18 32 22 27M38 27Q42 32 46 27M52 4H60L52 13H60"/></svg><span></span>`
  document.body.append(notice)
  let timeout = 0
  function hide() {
    clearTimeout(timeout)
    notice.hidden = true
  }
  window.addEventListener('pointerdown', hide, true)
  window.addEventListener('keydown', hide, true)
  // A wash can finish mid-drag. Its release must not dismiss the new reminder.
  window.addEventListener(
    'click',
    (event) => {
      if (event.detail === 0) hide()
    },
    true,
  )
  document.addEventListener('visibilitychange', hide)
  window.addEventListener('resize', () => {
    if (!notice.hidden) positionNotice(notice)
  })
  return (daily: boolean) => {
    const text = daily ? '今天先玩到这里吧' : '休息一下，看看远处吧'
    notice.querySelector('span')!.textContent = text
    notice.hidden = false
    positionNotice(notice)
    timeout = window.setTimeout(hide, 6000)
    if (!window.speechSynthesis?.speaking && !window.speechSynthesis?.pending)
      say(text)
  }
}

function finished() {
  return [...document.querySelectorAll('[data-replay], [data-finished]')].some(
    (node) => !node.closest('[inert]') && node.getClientRects().length > 0,
  )
}

// Accumulate only active game time. Sampling also catches automatic finishes
// (a race or a drive) without adding callbacks to every game.
export function trackPlay(town: HTMLElement, say: (text: string) => void) {
  const showNotice = createNotice(say)
  let previous = Date.now()
  let activeUntil = previous
  let playing = false
  let dirty = false
  let lastWrite = previous
  let usage = readUsage(previous)
  let today = dateKey(new Date(previous))
  let rest = settingMinutes(reminders[0])
  let daily = settingMinutes(reminders[1])

  function flush() {
    if (!dirty) return
    storage.setItem(usageKey, JSON.stringify(usage))
    lastWrite = previous
    dirty = false
  }
  function sample() {
    const now = Date.now()
    const date = new Date(now)
    const day = dateKey(date)
    const end = Math.min(now, activeUntil)
    if (now - usage.lastPlay >= 5 * minute || now < usage.lastPlay)
      usage.continuous = 0
    if (playing && end > previous && now - previous < 5 * minute) {
      const startOfDay = new Date(
        date.getFullYear(),
        date.getMonth(),
        date.getDate(),
      ).getTime()
      const beforeMidnight = Math.max(0, Math.min(end, startOfDay) - previous)
      usage.days[today] = (usage.days[today] ?? 0) + beforeMidnight
      usage.days[day] = (usage.days[day] ?? 0) + end - previous - beforeMidnight
      usage.continuous += end - previous
      usage.lastPlay = end
      dirty = true
    }
    if (today !== day) {
      today = day
      const keep = new Set(week(date).map(dateKey))
      for (const key of Object.keys(usage.days))
        if (!keep.has(key)) delete usage.days[key]
      dirty = true
    }
    previous = now
    const atEnd = !town.hidden || finished()
    const stopped = playing && atEnd
    playing = !atEnd && !document.hidden && !town.closest('main[hidden]')
    if (stopped && !document.hidden) {
      const dayDue =
        daily > 0 &&
        usage.notified !== today &&
        usage.days[today] >= daily * minute
      if (dayDue || (rest > 0 && usage.continuous >= rest * minute)) {
        if (dayDue) usage.notified = today
        usage.continuous = 0
        dirty = true
        showNotice(dayDue)
      }
    }
    if (!playing || now - lastWrite >= 5000 || now >= activeUntil) flush()
  }
  function active() {
    if (document.hidden) return
    if (Date.now() >= activeUntil) sample()
    activeUntil = Date.now() + minute
  }
  for (const event of ['pointerdown', 'pointerup', 'keydown', 'click'])
    window.addEventListener(event, active, true)
  new MutationObserver(sample).observe(town, {
    attributes: true,
    attributeFilter: ['hidden'],
  })
  document.addEventListener('visibilitychange', sample)
  window.addEventListener('pagehide', () => {
    sample()
    flush()
    playing = false
  })
  window.addEventListener('storage', (event) => {
    if (event.key === usageKey && !dirty) usage = readUsage(Date.now())
    if (reminders.some((option) => option.key === event.key)) updateSettings()
  })
  window.setInterval(sample, 1000)
  function updateSettings() {
    rest = settingMinutes(reminders[0])
    daily = settingMinutes(reminders[1])
  }
  return updateSettings
}
