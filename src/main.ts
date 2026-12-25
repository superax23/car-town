import { setupFamily } from './family'
import { describe, englishEnabled } from './english'
import { storage, seeVehicle } from './progress'
import { setupTransit } from './transit'
import { racing } from './race'
import { journey } from './journey'
import { dashboard, travel, levelOf, setLevel, type Measure } from './condition'
import { setupStudio } from './studio'
import { setHeader, setupSettings } from './header'
import { setupService } from './service'
import { playHorn, stopHorn, vehicleSound } from './sounds'
import { createTown, type Destination } from './town'
import { setupSite } from './site'
import { fleet, palette, paintIndex } from './fleet'
import { setupGames } from './games'
import './style.css'
import { guide, setupGuidance } from './guidance'
import { actionArt, illustrate } from './actionArt'
import { Vector3 } from 'three'
import { createCar } from './car'
import { icon } from './icons'

const main = document.querySelector('main')!
let canvas = document.querySelector<HTMLCanvasElement>('#car')!
const graphicsHelp = document.querySelector<HTMLElement>('#graphics-help')!
const retry = graphicsHelp.querySelector('button')!

function showGraphicsHelp() {
  main.hidden = true
  graphicsHelp.hidden = false
  retry.focus()
}

// Leave a working reload form even if an older browser cannot run the module.
async function startCar() {
  for (;;) {
    try {
      const context =
        canvas.getContext('webgl2', { alpha: true, antialias: true }) ??
        canvas.getContext('webgl2', { alpha: true, antialias: false })
      if (context && !context.isContextLost()) return createCar(canvas, context)
    } catch (error) {
      console.warn('无法初始化车辆画面', error)
    }
    showGraphicsHelp()
    await new Promise<void>((resolve) => {
      retry.form!.onsubmit = (event) => {
        event.preventDefault()
        resolve()
      }
    })
    // Discard any listeners left by a partially initialized WebGL renderer.
    const fresh = canvas.cloneNode() as HTMLCanvasElement
    canvas.replaceWith(fresh)
    canvas = fresh
  }
}
const car = await startCar()
retry.form!.onsubmit = null
graphicsHelp.hidden = true
main.hidden = false
const effects = document.querySelector<HTMLCanvasElement>('#effects')!
const ctx = effects.getContext('2d')!
const menu = document.querySelector('nav')!
const status = document.querySelector<HTMLElement>('#status')!
const meter = document.querySelector<HTMLElement>('#washMeter')!
const sound = document.querySelector<HTMLButtonElement>('#sound')!
const stage = document.querySelector<HTMLElement>('#platform')!
const road = document.querySelector<HTMLCanvasElement>('#driveway')!
const asphalt = road.getContext('2d')!
const tool = document.querySelector<HTMLElement>('#tool')!
document.querySelector('#logo')!.innerHTML = icon('logo')

let audio: AudioContext | undefined
let muted = storage.getItem('muted') === 'yes'
function updateSound() {
  sound.innerHTML = icon(muted ? 'mute' : 'sound') + '声音'
  sound.setAttribute('aria-checked', String(!muted))
}
updateSound()
setupGuidance(say)
function say(text: string, language = 'zh-CN', unavailable?: () => void) {
  if (muted || document.hidden) return
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    unavailable?.()
    return
  }
  speechSynthesis.cancel()
  const voice = new SpeechSynthesisUtterance(text)
  voice.lang = language
  voice.rate = language === 'en-US' ? 0.82 : 0.92
  voice.onerror = (event) => {
    if (event.error !== 'canceled' && event.error !== 'interrupted')
      unavailable?.()
  }
  speechSynthesis.speak(voice)
}
function soundContext() {
  if (muted || document.hidden || !window.AudioContext) return
  if (!audio || audio.state === 'closed') {
    try {
      audio = new AudioContext()
    } catch {
      // Audio may be unavailable. Keep touch controls and speech usable.
      return
    }
  }
  if (audio.state !== 'running') {
    void audio.resume().catch(() => {
      // After an interruption Safari may require another tap to resume.
    })
  }
  return audio
}
function effect(
  id: number,
  action: Parameters<typeof vehicleSound>[2] = 'work',
) {
  if (muted || document.hidden) return
  if (action === 'horn') {
    void playHorn(id).catch((error) => {
      if (error.name === 'AbortError') return
      const context = soundContext()
      if (context) vehicleSound(context, id, action)
    })
    return
  }
  const context = soundContext()
  if (context) vehicleSound(context, id, action)
}
function tone(hz: number, duration = 0.12, delay = 0) {
  const context = soundContext()
  if (!context) return
  const osc = context.createOscillator()
  const gain = context.createGain()
  osc.type = 'sine'
  const start = context.currentTime + delay
  osc.frequency.setValueAtTime(hz, start)
  osc.frequency.exponentialRampToValueAtTime(hz * 1.24, start + duration)
  gain.gain.setValueAtTime(0.001, start)
  gain.gain.linearRampToValueAtTime(0.11, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
  osc.connect(gain).connect(context.destination)
  osc.start(start)
  osc.stop(start + duration)
}
sound.onclick = () => {
  muted = !muted
  storage.setItem('muted', muted ? 'yes' : 'no')
  if (muted) {
    stopHorn()
    window.speechSynthesis?.cancel()
    void audio?.close()
    audio = undefined
  } else tone(650)
  updateSound()
  games.soundChanged()
}

type Mode =
  | 'transit'
  | 'race'
  | 'paint'
  | 'factory'
  | 'service'
  | 'site'
  | 'play'
  | 'soap'
  | 'roller'
  | 'rinse'
  | 'dry'
  | 'wax'
  | 'drive'
  | 'clean'
  | 'arrived'
let mode: Mode = 'play'
let angle = car.home
let target = angle
let spin = 0
let wheelSpeed = 0
let lights = false
let jump = 0
let started = 0
let lane = 0
let carX = 0
let collected = 0
let lastStar = -1
let lastSegment = -1
let dirt = 0
let pointer: number | undefined
let startX = 0
let startY = 0
let startAngle = 0
let dragged = false
let lastPop = 0
let washTarget: [number, number] = [0, 0]
let selected = fleet.findIndex((v) => v.name === storage.getItem('vehicle'))
if (selected < 0) selected = 0
const panel = document.querySelector<HTMLElement>('#games')!
const extras = document.querySelector<HTMLElement>('#extras')!
const previews = new Map<number, string>()
function preview(id: number, active = false) {
  if (active) return car.thumbnail(palette[paintIndex(id)], id, true)
  const cached = previews.get(id)
  if (cached) return cached
  const image = car.thumbnail(palette[paintIndex(id)], id)
  previews.set(id, image)
  return image
}
function selectVehicle(id: number) {
  selected = id
  car.select(id)
  paint(paintIndex(id))
  canvas.setAttribute(
    'aria-label',
    fleet[id].name + '，拖动旋转，点车灯开灯，点车身按喇叭',
  )
  storage.setItem('vehicle', fleet[id].name)
}
// Only user-initiated page changes belong in history, not rounds or wash steps.
const historyStack: { label: string; restore: () => void }[] = []
function remember(label: string, restore: () => void) {
  historyStack.push({ label, restore })
}
function goBack() {
  window.speechSynthesis?.cancel()
  const page = historyStack.pop()
  if (page) page.restore()
  else showTown()
}
function backLabel() {
  return historyStack[historyStack.length - 1]?.label ?? '返回上一级'
}
function leaveGarage(next: Mode) {
  remember('回车库', returnToGarage)
  switchMode(next)
}
let station: Exclude<Measure, 'wash'> | 'hub' = 'hub'
const service = setupService(
  preview,
  say,
  tone,
  () => {
    remember('回服务区', () => switchMode('service'))
    switchMode('soap')
  },
  (restore) => {
    remember('返回上一级', () => switchMode('service', undefined, restore))
    switchMode('drive')
  },
  (vehicleId) => effect(vehicleId, 'start'),
  goBack,
)
const race = racing(
  car,
  preview,
  say,
  tone,
  (id) => effect(id, 'start'),
  goBack,
)
const transit = setupTransit(car, say, tone, effect, goBack)
const { map: town, show: showMap } = createTown(enterTownStop, preview)
function showTown() {
  switchMode('play')
  main.dataset.mode = 'town'
  sizeLayer(ctx, 0)
  showMap()
  historyStack.length = 0
}
function enterTownStop(id: Destination) {
  town.hidden = true
  remember(
    id === 'play' ? '回我的车库' : id === 'service' ? '回小镇' : '返回上一级',
    showTown,
  )
  tone(550, 0.12)
  if (id === 'play' || id === 'paint' || id === 'factory') {
    switchMode(id)
  } else if (id === 'listen' || id === 'match') {
    games.open(id)
  } else if (id === 'kart') switchMode('race', id)
  else if (id === 'service' || id === 'drive' || id === 'race') switchMode(id)
  else if (['road', 'house', 'bridge', 'mine', 'free'].includes(id))
    switchMode('site', id)
  else switchMode('transit', id)
}
function returnToGarage() {
  switchMode('play')
}
const games = setupGames(
  preview,
  (id, english) => {
    games.close()
    if (historyStack[historyStack.length - 1]?.restore === returnToGarage)
      historyStack.pop()
    else remember('回选车', () => games.open('garage'))
    seeVehicle(id)
    selectVehicle(id)
    switchMode('play')
    if (english) say(fleet[id].english, 'en-US')
    else say(fleet[id].fact)
  },
  () => {
    games.close()
    goBack()
  },
  say,
  tone,
  () => muted,
  (id) => effect(id),
)
const site = setupSite(car, preview, say, tone, goBack, effect)
function paint(index: number) {
  car.paint.color.set(palette[index])
}
const studio = setupStudio(
  say,
  tone,
  (step) => {
    car.assemble(step)
    jump = step === 0 ? 0 : 0.65
    wheelSpeed = step === 2 ? 7 : 0
    lights = step === 7
    target = step === 7 ? car.home : -1.13
    if (step === 7) selectVehicle(0)
  },
  (id, tool) => {
    paint(paintIndex(id))
    car.decorate(id)
    previews.delete(id)
    target = tool === 'body' ? car.home : -1.28
    if (tool === 'hub') wheelSpeed = 6
  },
  () => {
    remember('回喷漆屋', () => switchMode('paint'))
    switchMode('drive')
  },
  () => {
    remember('回装配厂', () => switchMode('factory'))
    switchMode('paint')
  },
)
selectVehicle(selected)

function button(id: string, label: string, action: () => void) {
  const element = document.createElement('button')
  element.innerHTML =
    '<span>' + (actionArt(label) || icon(id)) + '</span>' + label
  element.dataset.id = id
  element.onclick = action
  menu.append(element)
  return element
}
const actions = [
  '探索',
  '升梯',
  '警灯',
  '看车厢',
  '转轮',
  '顶灯',
  '车门',
  '起吊',
  '警灯',
  '搅拌',
  '抬铲',
  '卸货',
  '压路',
  '挖土',
  '车门',
  '洒水',
  '收垃圾',
  '加速',
  '抬拖臂',
  '开货门',
  '放坡道',
]
let exploring = false
function usePanel(name: string) {
  if (name === '转一转') {
    target += Math.PI * 2
    return
  }
  const opened = car.togglePanel(name)
  if (englishEnabled() && name === '车门')
    say(opened ? 'Open' : 'Close', 'en-US')
  else say(name + (opened ? '打开啦' : '关好啦'))
  tone(opened ? 660 : 440)
  target = name === '后备箱' ? -2.85 : name === '雨刷' ? -0.2 : -1.04
  for (const key of extras.querySelectorAll('button')) {
    if (key.textContent === name)
      key.setAttribute('aria-pressed', String(opened))
  }
}
function playFeature() {
  if (selected === 0) {
    if (exploring) {
      switchMode('play')
      return
    }
    exploring = true
    setHeader(fleet[selected].name, '回车库', () => switchMode('play'))
    car.explore(true)
    target = -1.04
    menu.querySelector('[data-id=action]')!.innerHTML =
      '<span>' + actionArt('完成') + '</span>完成'
    extras.replaceChildren()
    for (const name of ['车门', '车窗', '雨刷', '后备箱', '转一转']) {
      const key = document.createElement('button')
      illustrate(key, name)
      key.onclick = () => usePanel(name)
      extras.append(key)
    }
    layout()
    say('点一点，看看车门怎么打开？')
    return
  }
  car.feature()
  effect(selected)
  if (selected === 0) target += Math.PI * 2
  else {
    const view = [3, 15, 16, 17, 18, 19, 20].includes(selected) ? -2.44 : -1.07
    target = view + Math.PI * 2 * Math.round((angle - view) / (2 * Math.PI))
  }
  if (selected === 4 || selected === 17) wheelSpeed = 8
  if (englishEnabled()) say(fleet[selected].english, 'en-US')
  else say(fleet[selected].fact)
  jump = 0.38
}
function honk() {
  effect(selected, 'horn')
  jump = 1
}
function toggleLights() {
  lights = !lights
  if (lights && Math.cos(angle) < 0.3)
    target =
      car.home + 2 * Math.PI * Math.round((angle - car.home) / (2 * Math.PI))
  if (englishEnabled()) say(lights ? 'Lights on' : 'Lights off', 'en-US')
  else say(lights ? '车灯亮啦！' : '车灯关上啦。')
  menu
    .querySelector('[data-id=light]')
    ?.setAttribute('aria-pressed', String(lights))
  const light = menu.querySelector('[data-id=light]')
  if (light) light.lastChild!.textContent = lights ? '关灯' : '开灯'
  tone(lights ? 680 : 320)
}
function moveLane(direction: number) {
  lane = Math.max(-1, Math.min(1, lane + direction))
  tone(290)
}
// Share one resolution budget across WebGL and the two overlay canvases.
// A large Retina screen should not allocate three full-resolution buffers.
function drawingRatio() {
  const lowPower =
    navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4
  const pixels = lowPower ? 1250000 : 2000000
  const cap =
    mode === 'race'
      ? 1.4
      : mode === 'transit' || main.dataset.site === 'port'
        ? 1.5
        : 2
  return Math.min(
    devicePixelRatio,
    lowPower ? 1.25 : cap,
    Math.sqrt(pixels / (innerWidth * innerHeight)),
  )
}

function sizeLayer(context: CanvasRenderingContext2D, ratio: number) {
  const layer = context.canvas
  const width = Math.max(1, Math.floor(innerWidth * ratio))
  const height = Math.max(1, Math.floor(innerHeight * ratio))
  if (layer.width !== width) layer.width = width
  if (layer.height !== height) layer.height = height
  if (ratio) context.setTransform(ratio, 0, 0, ratio, 0, 0)
}
function layout() {
  const garage =
    mode === 'play' && menu.offsetHeight
      ? {
          top: extras.getBoundingClientRect().bottom + 10,
          bottom: menu.getBoundingClientRect().top - 6,
        }
      : undefined
  const ratio = drawingRatio()
  car.layout(
    ratio,
    mode === 'drive',
    mode === 'paint' || mode === 'factory',
    garage,
  )
  const needsEffects =
    mode !== 'service' &&
    mode !== 'site' &&
    mode !== 'race' &&
    mode !== 'transit' &&
    main.dataset.mode !== 'town'
  sizeLayer(ctx, needsEffects ? ratio : 0)
  sizeLayer(asphalt, mode === 'drive' ? ratio : 0)
}
window.addEventListener('resize', layout)
const trip = journey(asphalt, say)
function switchMode(next: Mode, stop?: Destination, resume?: () => void) {
  stopHorn()
  exploring = false
  if (next === 'drive' && mode !== 'drive') trip.reset()
  trip.close()
  tool.hidden = true
  delete canvas.dataset.demo
  games.close()
  if (mode === 'factory' || mode === 'paint') {
    studio.close()
    if (mode === 'factory') {
      car.assemble(7)
      paint(paintIndex(selected))
    }
  }
  if (mode === 'race') {
    race.close()
    paint(paintIndex(selected))
  }
  if (mode === 'transit') {
    transit.close()
    paint(paintIndex(selected))
  }
  if (mode === 'service' && next !== 'drive') service.close()
  if (mode === 'site') {
    site.close()
    paint(paintIndex(selected))
  }
  dirt = 100 - levelOf(selected, 'wash')
  extras.hidden = next !== 'play'
  car.select(selected)
  mode = next
  main.dataset.mode = next
  if (next === 'site') main.dataset.site = stop
  else delete main.dataset.site
  started = performance.now()
  pointer = undefined
  jump = 0
  wheelSpeed = 0
  lights = false
  road.hidden = next !== 'drive'
  stage.hidden = !road.hidden
  meter.hidden = !washSteps.includes(next)
  status.hidden = next === 'play'
  status.textContent = ''
  status.classList.remove('wash-instruction')
  menu.replaceChildren()
  menu.toggleAttribute('data-finished', next === 'clean' || next === 'arrived')
  carX = lane = 0
  angle = target = next === 'drive' ? Math.PI : car.home
  if (next !== 'play') layout()
  if (next === 'play') setHeader(fleet[selected].name, backLabel(), goBack)
  if (next === 'drive' || next === 'arrived')
    setHeader('公路旅行', backLabel(), goBack)
  if (washSteps.includes(next) || next === 'clean')
    setHeader('洗车站', backLabel(), goBack)
  if (next === 'paint' || next === 'factory') {
    status.hidden = true
    const assembly = next === 'factory'
    if (assembly) {
      car.select(0)
      paint(paintIndex(0))
    }
    setHeader(assembly ? '汽车装配厂' : '喷漆屋', backLabel(), goBack)
    studio.open(selected, assembly)
    return
  }
  if (next === 'transit') {
    status.hidden = true
    stage.hidden = true
    transit.open(stop!)
    return
  }
  if (next === 'race') {
    status.hidden = true
    stage.hidden = true
    race.open(stop === 'kart')
    return
  }
  if (next === 'service') {
    status.hidden = true
    if (resume) resume()
    else service.open(selected, station, backLabel())
    station = 'hub'
    return
  }
  if (next === 'site') {
    status.hidden = true
    site.open(selected, stop)
    return
  }
  if (next === 'play') {
    window.speechSynthesis?.cancel()
    dashboard(extras, selected, (key) => {
      if (key === 'wash') return leaveGarage('soap')
      station = key
      leaveGarage('service')
    })
    const changeCar = document.createElement('button')
    changeCar.id = 'change-car'
    changeCar.innerHTML = '<span aria-hidden="true">⇄</span>换车'
    changeCar.onclick = () => {
      remember('回泡泡车库', returnToGarage)
      games.open('garage')
    }
    extras.append(changeCar)
    button('paint', '喷漆屋', () => {
      leaveGarage('paint')
      tone(520)
    })
    button('light', '开灯', toggleLights).setAttribute('aria-pressed', 'false')
    button('horn', '按喇叭', honk)
    button('action', actions[selected], playFeature)
    button('wash', '洗车', () => leaveGarage('soap'))
    button('drive', '出发', () => {
      leaveGarage('drive')
    })
    layout()
  } else if (next === 'drive') {
    effect(selected, 'start')
    collected = 0
    lastStar = -1
    lastSegment = -1
    trip.open(() => switchMode('drive'))
    status.textContent = '⭐ 0　去' + trip.name + '喽！'
    say('去' + trip.name + '喽！左右点一点，接星星。')
    button('left', '向左', () => moveLane(-1))
    button('horn', '按喇叭', honk)
    button('right', '向右', () => moveLane(1))
  } else if (next === 'clean' || next === 'arrived') {
    if (next === 'clean') setLevel(selected, 'wash', 100)
    status.textContent =
      next === 'clean'
        ? '洗干净啦！'
        : '到' + trip.name + '啦！　⭐ ' + collected
    say(
      next === 'clean'
        ? '小汽车洗干净啦！家里的玩具车也干净吗？'
        : '到' + trip.name + '啦！',
    )
    ;[523, 659, 784, 1047].forEach((pitch, i) => tone(pitch, 0.25, i * 0.1))
    button('wash', '再洗一次', () => {
      if (next === 'arrived') {
        remember('回公路旅行', () => switchMode('drive'))
      }
      switchMode('soap')
    })
    button('drive', next === 'clean' ? '出发' : '再开一次', () => {
      if (next === 'clean') remember('回洗车站', () => switchMode('soap'))
      switchMode('drive')
    })
  } else {
    const symbol =
      next === 'soap' ? 'wash' : next === 'wax' ? 'action' : 'water'
    if (next === 'soap' || next === 'rinse' || next === 'wax') {
      washTarget = [innerWidth * 0.5, innerHeight * 0.5]
      guide(canvas, {
        from: () => washTarget,
        gesture: 'wipe',
        voice: next === 'rinse' ? '冲一冲吧' : '擦一擦吧',
      })
    }
    tool.innerHTML = icon(symbol)
    if (next === 'soap') washDirt = 1 - levelOf(selected, 'wash') / 100
    for (const patch of patches) patch.done = false
    progress(0)
    status.textContent = [
      '擦一擦，抹泡泡',
      '滚刷转起来！',
      '冲一冲，洗干净',
      '暖风吹干啦',
      '擦一擦，打亮车身',
    ][washSteps.indexOf(next)]
    if (next === 'roller') effect(9)
    if (next === 'dry') effect(selected, 'water')
    const word = next === 'soap' ? 'Bubbles' : next === 'rinse' ? 'Water' : ''
    const instruction = status.textContent
    const repeat = () => {
      if (englishEnabled() && word) say(word, 'en-US')
      else say(instruction)
    }
    const replay = document.createElement('button')
    replay.className = 'wash-prompt'
    replay.textContent = status.textContent
    if (englishEnabled() && word) replay.textContent += ' · ' + word
    replay.onclick = repeat
    status.classList.add('wash-instruction')
    status.replaceChildren(replay)
    repeat()
  }
}

// Coordinates sit on the visible panels of the parked car, so progress survives a resize.
const patches = [
  [-0.5, 2.22, 1.03],
  [0.1, 1.94, 1.07],
  [0.67, 2.08, 1.02],
  [1.08, 2, 0.35],
  [1.1, 2.11, -0.65],
  [1.04, 1.95, -1.18],
  [-0.53, 1.57, 1.57],
  [0.4, 1.6, 1.47],
  [-0.67, 1.13, 1.99],
  [0, 0.88, 1.93],
  [0.68, 1.16, 2],
  [1.14, 1.16, 1.51],
  [1.21, 1.22, 0.46],
  [1.2, 1.1, -0.16],
  [1.19, 1.33, -1.01],
  [1.36, 0.5, 1.14],
  [1.36, 0.55, -1.15],
  [1.15, 0.79, -1.59],
].map(([x, y, z]) => ({ point: new Vector3(x, y, z), done: false }))
const washSteps: Mode[] = ['soap', 'roller', 'rinse', 'dry', 'wax']
function progress(fraction: number) {
  const bar = meter.firstElementChild as HTMLElement
  bar.style.width =
    ((washSteps.indexOf(mode) + fraction) * 100) / washSteps.length + '%'
}
const drops: { x: number; y: number; life: number; vx: number }[] = []
function scrub(x: number, y: number) {
  tool.hidden = false
  tool.style.left = x + 'px'
  tool.style.top = y + 'px'
  let changed = false
  for (const patch of patches) {
    const p = car.project(patch.point)
    if (patch.done || Math.hypot(p.x - x, p.y - y) > car.unit * 0.53 + 10)
      continue
    patch.done = true
    changed = true
    for (let i = 0; i < 5; i++) {
      drops.push({
        x: p.x,
        y: p.y,
        life: Math.random() * 0.4 + 0.4,
        vx: (Math.random() - 0.5) * 115,
      })
    }
  }
  if (!changed) return
  const now = performance.now()
  if (now - lastPop > (mode === 'rinse' ? 190 : 65)) {
    if (mode === 'rinse') effect(selected, 'water')
    else tone(400 + Math.random() * 530)
    lastPop = now
  }
  const count = patches.filter((p) => p.done).length
  progress(count / patches.length)
  if (count >= patches.length - 2)
    switchMode(mode === 'soap' ? 'roller' : mode === 'rinse' ? 'dry' : 'clean')
}
function steer(x: number) {
  lane = Math.max(
    -1,
    Math.min(1, Math.round((x - innerWidth / 2) / laneWidth())),
  )
}
canvas.onpointerdown = (event) => {
  if (
    mode === 'site' ||
    mode === 'roller' ||
    mode === 'dry' ||
    pointer !== undefined
  )
    return
  pointer = event.pointerId
  canvas.setPointerCapture(pointer)
  startX = event.clientX
  startY = event.clientY
  startAngle = angle
  dragged = false
  if (mode === 'soap' || mode === 'rinse' || mode === 'wax')
    scrub(startX, startY)
  if (mode === 'drive') steer(startX)
}
canvas.onpointermove = (event) => {
  if (pointer !== event.pointerId) return
  const x = event.clientX
  const y = event.clientY
  if (mode === 'soap' || mode === 'rinse' || mode === 'wax') {
    const steps = Math.ceil(
      Math.hypot(x - startX, y - startY) / (car.unit * 0.2),
    )
    for (let i = 1; i <= steps && pointer !== undefined; i++) {
      scrub(
        startX + ((x - startX) * i) / steps,
        startY + ((y - startY) * i) / steps,
      )
    }
    startX = x
    startY = y
    return
  }
  if (mode === 'drive') return steer(x)
  if (Math.hypot(x - startX, y - startY) > 7) dragged = true
  if (dragged) target = startAngle + ((x - startX) / car.unit) * 1.25
}
canvas.onpointercancel = () => {
  pointer = undefined
  tool.hidden = true
}
canvas.onpointerup = (event) => {
  if (pointer !== event.pointerId) return
  pointer = undefined
  tool.hidden = true
  if (dragged || mode !== 'play') return
  const part = car.part(event.clientX, event.clientY)
  if (exploring && ['车门', '车窗', '后备箱', '雨刷'].includes(part))
    usePanel(part)
  if (part === 'light') toggleLights()
  if (part === 'body') honk()
  if (part === 'feature') playFeature()
  if (part === 'wheel') {
    wheelSpeed = 9
    if (englishEnabled()) say('Wheel', 'en-US')
    else say('车轮转起来啦！')
    tone(270, 0.4)
  }
}
window.onkeydown = (event) => {
  if (main.hidden || document.querySelector('dialog[open]')) return
  if (event.key === 'Escape') {
    document.querySelector<HTMLButtonElement>('#home')!.click()
    return
  }
  if (mode === 'race') {
    race.key(event.code)
    return
  }
  if (!panel.hidden) return
  const step =
    event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
  if (mode === 'drive' && step) moveLane(step)
  if (mode === 'play') target += step * 0.3
}
function circle(
  x: number,
  y: number,
  r: number,
  fill: string | CanvasGradient,
) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}
function bubble(x: number, y: number, r: number) {
  const grad = ctx.createRadialGradient(x - r * 0.38, y - r * 0.4, 0, x, y, r)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.7, '#c3f4ff')
  grad.addColorStop(1, '#81d9fa')
  circle(x, y, r, grad)
  circle(x - r * 0.32, y - r * 0.36, r * 0.22, 'white')
}
function washMachine(elapsed: number) {
  const t = Math.min(1, elapsed / 2.2)
  const roller = mode === 'roller'
  const unit = car.unit
  const x = innerWidth / 2 + (t - 0.5) * 5.5 * unit
  const y = innerHeight * 0.46
  progress(t)
  for (const [i, patch] of patches.entries()) {
    const point = car.project(patch.point)
    if (roller) bubble(point.x, point.y, unit * (point.x < x ? 0.33 : 0.21))
    else if (point.x > x)
      bubble(point.x, point.y + Math.sin(i + t * 6) * unit * 0.08, unit * 0.1)
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.lineCap = 'round'
  if (roller) {
    ctx.fillStyle = '#365578'
    ctx.fillRect(-unit * 0.085, -unit * 1.86, unit * 0.17, unit * 3.72)
    for (let i = 0; i < 28; i++) {
      const v = (i - 13.5) * unit * 0.115
      const radius = unit * (0.34 + 0.04 * Math.sin(i + elapsed * 27))
      ctx.strokeStyle = ['#1583be', '#2bcaf9', '#affaff', '#ffba26'][
        Math.floor(i / 4) % 4
      ]
      ctx.lineWidth = 0.157 * unit
      ctx.beginPath()
      ctx.moveTo(-radius, v)
      ctx.lineTo(radius, v)
      ctx.stroke()
    }
  } else {
    for (let i = -4; i <= 4; i++) {
      const v = unit * i * 0.32
      const wave = Math.sin(elapsed * 11 + i) * unit * 0.14
      ctx.strokeStyle = '#f4ffffdf'
      ctx.lineWidth = unit * 0.056
      ctx.beginPath()
      ctx.moveTo(-unit * 0.73 + wave, v)
      ctx.bezierCurveTo(
        -unit * 0.2,
        v + wave,
        unit * 0.12,
        v - wave,
        unit * 0.38 + wave,
        v,
      )
      ctx.stroke()
    }
  }
  ctx.restore()
  if (t >= 1) switchMode(roller ? 'rinse' : 'wax')
}
let washDirt = 1
function washFrame(elapsed: number) {
  let first
  for (const [i, patch] of patches.entries()) {
    const { x, y } = car.project(patch.point)
    const size = car.unit * 0.216
    if (!patch.done && !first) first = { x, y }
    if (mode === 'wax') {
      if (!patch.done)
        star(x, y, size * (0.57 + 0.1 * Math.sin(elapsed * 4 + i)))
      else circle(x, y, size * 0.14, 'white')
    } else if (mode === 'soap' && !patch.done) {
      if (!washDirt) {
        star(x, y, size * 0.35)
        continue
      }
      const mudSize = size * Math.sqrt(washDirt)
      for (let j = 0; j < 7; j++) {
        const a = i + j * 0.94
        circle(
          x + Math.sin(a) * mudSize * 0.68,
          y + Math.cos(a) * mudSize * 0.63,
          mudSize * (0.33 + (j % 3) * 0.17),
          '#8d5129',
        )
      }
      circle(x, y, mudSize * 0.78, '#8d5129')
      circle(x - mudSize * 0.24, y - mudSize * 0.44, mudSize * 0.2, '#c8864e')
      circle(x + mudSize * 1.32, y - mudSize * 0.9, mudSize * 0.2, '#8d5129')
    } else if (mode === 'soap' || !patch.done) {
      bubble(x, y, size * 1.2)
      bubble(x + size * 0.84, y - size * 0.55, size * 0.72)
      bubble(x - size * 0.78, y + size * 0.5, size * 0.6)
    }
  }
  if (mode === 'rinse' && !tool.hidden) {
    const x = parseFloat(tool.style.left)
    const y = parseFloat(tool.style.top)
    for (let i = 0; i < 9; i++) {
      const t = (elapsed * 2.5 + i / 9) % 1
      circle(
        x + Math.sin(i * 25) * t * car.unit * 0.36,
        y + t * car.unit * 0.58,
        car.unit * 0.07 * (1 - t),
        '#51ccff',
      )
    }
  }
  if (first) washTarget = [first.x, first.y]
}
function star(x: number, y: number, r: number) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 ? r * 0.53 : r
    ctx.lineTo(
      x + Math.sin((i * Math.PI) / 5) * radius,
      y - Math.cos((i * Math.PI) / 5) * radius,
    )
  }
  ctx.closePath()
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#ec8616'
  ctx.lineWidth = r * 0.17
  ctx.stroke()
  ctx.fillStyle = '#ffdc35'
  ctx.fill()
}
function laneWidth() {
  return Math.min(innerWidth * 0.245, innerHeight * 0.28)
}
// A trip should not finish in the background when a parent switches apps.
let hiddenAt = 0
function updatePause() {
  if (document.hidden || main.hidden) {
    if (hiddenAt) return
    hiddenAt = performance.now()
    stopHorn()
    if (audio?.state === 'running') void audio.suspend()
    window.speechSynthesis?.cancel()
  } else if (hiddenAt) {
    started += performance.now() - hiddenAt
    if (audio) soundContext()
    previous = performance.now()
    hiddenAt = 0
  }
}
document.addEventListener('visibilitychange', updatePause)
canvas.addEventListener('webglcontextlost', (event) => {
  event.preventDefault()
  graphicsHelp.querySelector('h2')!.textContent = '画面暂停了'
  graphicsHelp.querySelector('p')!.textContent =
    '正在恢复画面。如果一直没有恢复，可以重新加载，本局会重新开始。'
  retry.textContent = '重新加载'
  retry.form!.onsubmit = (event) => {
    event.preventDefault()
    location.reload()
  }
  showGraphicsHelp()
  updatePause()
})
canvas.addEventListener('webglcontextrestored', () => {
  graphicsHelp.hidden = true
  main.hidden = false
  layout()
  site.invalidate()
  race.invalidate()
  updatePause()
})
const route = [0, -1, 0, 1, 1, 0, -1, 0, 1, 0, -1, 0]
function drawRoad(elapsed: number) {
  const center = innerWidth / 2
  const horizon = innerHeight * 0.32
  const depth = innerHeight - horizon
  const lane = laneWidth()
  const halfWidth = (t: number) => lane * (0.37 + 2.84 * t)
  asphalt.clearRect(0, 0, innerWidth, innerHeight)
  trip.landscape(elapsed, horizon)
  function strip(
    left: number,
    right: number,
    start: number,
    end: number,
    color: string,
  ) {
    asphalt.beginPath()
    asphalt.moveTo(center + left * halfWidth(start), horizon + depth * start)
    asphalt.lineTo(center + right * halfWidth(start), horizon + depth * start)
    asphalt.lineTo(center + right * halfWidth(end), horizon + depth * end)
    asphalt.lineTo(center + left * halfWidth(end), horizon + depth * end)
    asphalt.fillStyle = color
    asphalt.fill()
  }
  strip(-1.085, 1.085, 0, 1, '#fffce2')
  strip(-1, 1, 0, 1, '#7b97aa')
  for (const side of [-1, 1]) {
    for (let i = -1; i < 10; i++) {
      const t = (i + ((elapsed * 1.65) % 1)) / 10
      const start = Math.max(0, t) ** 2
      const end = Math.max(0, t + 0.053) ** 2
      strip(side, side * 1.085, start, end, '#ff8863')
      strip(side * 0.326, side * 0.346, start, end, '#ffffef')
    }
  }
  asphalt.beginPath()
  asphalt.ellipse(
    center + carX,
    innerHeight * 0.69,
    car.unit * 1.53,
    car.unit * 0.37,
    0,
    0,
    Math.PI * 2,
  )
  asphalt.fillStyle = '#1e3a5244'
  asphalt.fill()
}
function driveFrame(time: number) {
  const elapsed = trip.distance(time)
  drawRoad(elapsed)
  trip.overlays(time, innerWidth / 2, innerHeight * 0.32)
  if (trip.stopped(time)) {
    if (status.textContent !== '红灯停一停') {
      status.textContent = '红灯停一停'
      describe(say, 'Stop')
    }
    return
  }
  if (status.textContent === '红灯停一停') {
    status.textContent = '绿灯出发！'
    describe(say, 'Go')
  }
  const index = Math.floor(elapsed / 3)
  if (index >= route.length) return switchMode('arrived')
  if (index !== lastSegment) {
    if (index % 3 === 1) travel(selected, index === 4 && trip.muddy)
    lastSegment = index
  }
  const t = elapsed / 3 - index
  if (index === lastStar) return
  const x = route[index] * laneWidth()
  for (const direction of ['left', 'right']) {
    const delta = route[index] - lane
    menu
      .querySelector('[data-id=' + direction + ']')
      ?.classList.toggle(
        'steer-hint',
        t > 0.15 && (direction === 'left' ? delta < 0 : delta > 0),
      )
  }
  if (t >= 0.75 && Math.abs(carX - x) < laneWidth() * 0.6) {
    collected++
    lastStar = index
    tone(860, 0.26)
    status.textContent = '⭐ ' + collected + '　去' + trip.name + '喽！'
    jump = 0.6
  } else {
    star(
      innerWidth / 2 + x * (0.28 + 0.72 * t),
      innerHeight * (0.31 + 0.27 * t),
      car.unit * (0.31 + 0.23 * t),
    )
  }
}
function details(elapsed: number) {
  for (const side of [-1, 1]) {
    if (lights && Math.cos(angle) + side * Math.sin(angle) * 0.4 > 0.1) {
      const { x, y } = car.project(new Vector3(side * 0.724, 1.2, 2.1))
      const r = car.unit * 0.78
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
      grad.addColorStop(0, 'white')
      grad.addColorStop(0.31, '#fff899e0')
      grad.addColorStop(1, '#fff89800')
      circle(x, y, r, grad)
    }
    if (jump > 0.03 && mode !== 'factory') {
      const x = innerWidth / 2 + carX + side * car.unit * (2.6 - jump * 0.3)
      const y = innerHeight * (mode === 'drive' ? 0.54 : 0.4)
      ctx.font = 'bold ' + car.unit * 0.53 + 'px sans-serif'
      ctx.fillStyle = '#fff'
      ctx.fillText('♫', x - car.unit * 0.16, y + jump * 16)
    }
  }
  if (mode === 'clean' || mode === 'arrived') {
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * i) / 4
      star(
        innerWidth / 2 + Math.cos(a) * car.unit * 2.49,
        innerHeight * 0.45 + Math.sin(a) * car.unit * 1.48,
        car.unit * (0.14 + 0.05 * Math.sin(elapsed * 5 + i)),
      )
    }
  }
}
let hadEffects = false
let previous = performance.now()
function frame(now: number) {
  if (hiddenAt || !town.hidden || !panel.hidden || mode === 'service') {
    previous = now
    requestAnimationFrame(frame)
    return
  }
  const dt = Math.min(
    mode === 'site' || mode === 'race' || mode === 'transit' ? 0.25 : 0.05,
    (now - previous) / 1000,
  )
  previous = now
  if (mode === 'transit') {
    transit.frame(dt)
    requestAnimationFrame(frame)
    return
  }
  if (mode === 'race') {
    race.frame(dt)
    requestAnimationFrame(frame)
    return
  }
  if (mode === 'site') {
    site.frame(dt)
    requestAnimationFrame(frame)
    return
  }
  const elapsed = (now - started) / 1000
  if (mode === 'drive') {
    carX += (lane * laneWidth() - carX) * (1 - Math.exp(-dt * 9))
    lights = trip.night
    if (!trip.stopped(elapsed)) spin += dt * 8
  } else if (wheelSpeed > 0) {
    spin += dt * wheelSpeed
    wheelSpeed = Math.max(0, wheelSpeed - dt * 5)
  }
  angle +=
    (target - angle) * (1 - Math.exp(-dt * (pointer === undefined ? 5 : 18)))
  jump = Math.max(0, jump - dt * 2)
  car.render(
    angle,
    lights,
    Math.sin(jump * 10) * jump * 0.092,
    spin,
    carX,
    now / 1000,
  )
  const showDirt = mode === 'play' && !exploring && dirt > 30
  const needEffects =
    lights ||
    jump > 0 ||
    drops.length > 0 ||
    showDirt ||
    washSteps.includes(mode) ||
    mode === 'drive' ||
    mode === 'clean' ||
    mode === 'arrived'
  if (hadEffects || needEffects) ctx.clearRect(0, 0, innerWidth, innerHeight)
  hadEffects = needEffects
  if (!needEffects) {
    requestAnimationFrame(frame)
    return
  }
  if (mode === 'soap' || mode === 'rinse' || mode === 'wax') washFrame(elapsed)
  if (mode === 'roller' || mode === 'dry') washMachine(elapsed)
  if (mode === 'drive') driveFrame(elapsed)
  if (showDirt) {
    for (const patch of patches.slice(7, 7 + Math.floor(dirt / 13))) {
      const { x, y } = car.project(patch.point)
      circle(x, y, car.unit * 0.13, '#935433')
      circle(
        x + car.unit * 0.13,
        y + car.unit * 0.04,
        car.unit * 0.085,
        '#b57447',
      )
    }
  }
  details(elapsed)
  for (let i = drops.length - 1; i >= 0; i--) {
    const drop = drops[i]
    drop.life -= dt
    if (drop.life <= 0) {
      drops.splice(i, 1)
      continue
    }
    drop.x += dt * drop.vx
    drop.y -= dt * 120
    bubble(drop.x, drop.y, drop.life * car.unit * 0.132)
  }
  requestAnimationFrame(frame)
}
showTown()
setupSettings(setupFamily(town, say))
requestAnimationFrame(frame)
