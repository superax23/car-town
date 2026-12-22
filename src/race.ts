import { illustrate } from './actionArt'
import type { createCar } from './car'
import { fleet, garages } from './fleet'
import { setHeader } from './header'
import { tracks, kartTracks } from './raceTrack'
import { raceWorld } from './raceWorld'
import { travel } from './condition'
import './race.css'

const modes = ['欢乐比赛', '星星收集', '汽车大跳跃', '工程车比赛']
const symbols = ['🏁', '⭐', '🚀', '🚜']
const construction = garages[1].ids
export function racing(
  car: ReturnType<typeof createCar>,
  preview: (id: number) => string,
  say: (s: string) => void,
  tone: (hz: number, duration?: number, delay?: number) => void,
  engine: (id: number) => void,
  exit: () => void,
) {
  const ui = document.createElement('section')
  ui.id = 'race'
  ui.hidden = true
  document.querySelector('main')!.append(ui)
  let world: ReturnType<typeof raceWorld> | undefined
  let theme = 0,
    mode = 0,
    id = 17
  let state: 'setup' | 'picker' | 'countdown' | 'running' | 'finished' = 'setup'
  let distance = 0,
    time = 0,
    x = 0,
    lane = 0,
    stars = 0,
    boost = 0,
    cooldown = 0,
    air = 0,
    jumps = 0
  let kart = false
  let circuitIndex = 0
  let kartColor = 0
  const colors = [0xff3535, 0xb780ff, 0xff8525, 0x14cfdb]
  const backToSetup = () => (kart ? '回卡丁车' : '回赛车乐园')
  const currentTrack = () => (kart ? kartTracks[circuitIndex] : tracks[theme])
  let previousCount = 0
  let mud = 0
  let counter: HTMLElement,
    progress: HTMLElement,
    boostKey: HTMLButtonElement,
    message: HTMLElement
  let drag: number | undefined
  let startX = 0,
    startLane = 0
  function button(label: string, content: string, click: () => void) {
    const element = document.createElement('button')
    element.setAttribute('aria-label', label)
    if (['开始比赛', '再跑一次', '换赛道', '返回'].includes(label))
      illustrate(element, label)
    else element.innerHTML = content
    element.onclick = click
    return element
  }
  function close() {
    ui.hidden = true
    ui.replaceChildren()
    world?.dispose()
    world = undefined
    drag = undefined
    car.renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  }
  function open(isKart: boolean) {
    kart = isKart
    circuitIndex = 0
    theme = kart ? kartTracks[0].theme : 0
    mode = 0
    id = 17
    ui.hidden = false
    car.renderer.setPixelRatio(Math.min(1.4, devicePixelRatio))
    setup()
  }
  function setup() {
    state = 'setup'
    drag = undefined
    setHeader(kart ? '3D 卡丁车' : '赛车乐园', '回驾驶乐园', exit)
    ui.innerHTML = '<div class="race-setup"></div>'
    const bar = ui.firstElementChild!
    const track = currentTrack()
    if (kart) {
      bar.classList.add('kart-options')
      bar.append(
        button('选择赛道', track.icon + ' ' + track.name, () =>
          picker('选择赛道'),
        ),
        button(
          '换车颜色',
          '<span class="kart-paint" style="background:#' +
            colors[kartColor].toString(16) +
            '"></span>换颜色',
          () => {
            kartColor = (kartColor + 1) % colors.length
            tone(660)
            setup()
          },
        ),
        button('开始比赛', '出发 ▶', start),
      )
    } else
      bar.append(
        button('选择赛道', track.icon + ' ' + track.name, () =>
          picker('选择赛道'),
        ),
        button('比赛模式', symbols[mode] + ' ' + modes[mode], () =>
          picker('比赛模式'),
        ),
        button(
          '选择赛车',
          '<img alt="" src="' + preview(id) + '">' + fleet[id].name,
          () => picker('选择赛车'),
        ),
        button('开始比赛', '出发 ▶', start),
      )
    world?.dispose()
    world = raceWorld(
      car,
      theme,
      mode,
      id,
      kart ? kartTracks[circuitIndex] : undefined,
      colors[kartColor],
    )
    world.draw(0, 0, 0, 0, false, 0)
  }
  function picker(title: string) {
    const fromResult = state === 'finished'
    state = 'picker'
    setHeader(
      title,
      fromResult ? '回比赛结果' : backToSetup(),
      fromResult ? resultScreen : setup,
    )
    ui.innerHTML = '<div class="race-pick"></div>'
    const grid = ui.firstElementChild!
    function choice(
      name: string,
      art: string,
      selected: boolean,
      choose: () => void,
    ) {
      const option = button(name, art + '<strong>' + name + '</strong>', () => {
        choose()
        tone(700)
        setup()
      })
      option.setAttribute('aria-pressed', String(selected))
      grid.append(option)
    }
    if (kart) {
      grid.classList.add('kart-pick')
      kartTracks.forEach((track, i) =>
        choice(
          track.name,
          track.icon + '<small>' + '★'.repeat(i + 1) + '</small>',
          i === circuitIndex,
          () => {
            circuitIndex = i
            theme = track.theme
            say(track.name)
          },
        ),
      )
    } else if (title === '选择赛道')
      tracks.forEach((track, i) =>
        choice(track.name, track.icon, i === theme, () => (theme = i)),
      )
    else if (title === '比赛模式') {
      grid.classList.add('pairs')
      modes.forEach((name, i) =>
        choice(name, symbols[i], mode === i, () => {
          mode = i
          if (i === 3 && !construction.includes(id)) id = 13
        }),
      )
    } else {
      let page = garages.findIndex((g) => g.ids.includes(id))
      function show() {
        grid.replaceChildren()
        const group = garages[page]
        if (mode !== 3) {
          const tabs = document.createElement('div')
          tabs.className = 'race-tabs'
          garages.forEach((g, i) => {
            const tab = button(g.title, g.icon + ' ' + g.title, () => {
              page = i
              show()
            })
            tab.setAttribute('aria-pressed', String(i === page))
            tabs.append(tab)
          })
          grid.append(tabs)
        }
        for (const key of group.ids)
          choice(
            fleet[key].name,
            '<img alt="" src="' + preview(key) + '">',
            key === id,
            () => (id = key),
          )
        // Thumbnail rendering shares the race canvas. Restore the track behind the picker.
        world?.draw(0, 0, 0, 0, false, 0)
      }
      show()
    }
  }
  function steer(delta: number) {
    if (state !== 'running') return
    lane = clampLane(lane + delta)
  }
  function turbo() {
    if (state !== 'running' || cooldown > 0) return
    boost = 1.9
    cooldown = 4.2
    engine(id)
  }
  function start() {
    if (!world) return
    drag = undefined
    mud = 0
    distance = 0
    time = 0
    x = 0
    lane = 0
    stars = 0
    boost = 0
    cooldown = 0
    air = 0
    jumps = 0
    previousCount = 0
    for (const item of world.items) item.taken = false
    for (const rival of world.rivals) {
      rival.d = rival.lead
      rival.x = rival.lane
    }
    state = 'countdown'
    setHeader(currentTrack().name, backToSetup(), setup)
    ui.innerHTML =
      '<div class="race-progress"><i></i><span>🏁</span></div><div class="race-count"></div><div class="race-message"></div><div class="race-controls"></div>'
    counter = ui.querySelector('.race-count')!
    progress = ui.querySelector('i')!
    message = ui.querySelector('.race-message')!
    boostKey = button('加速', '⚡', turbo)
    ui.lastElementChild!.append(
      button('向左', '◀', () => steer(-1)),
      boostKey,
      button('向右', '▶', () => steer(1)),
    )
    say(
      kart
        ? '穿过绿门加速，绕开小路锥！'
        : [
            '左右开，闪电加速！',
            '接星星，五颗就能加速！',
            '开上跳台，飞起来！',
            '工程车，准备出发！',
          ][mode],
    )
  }
  ui.onpointerdown = (e) => {
    if (e.target !== ui || state !== 'running' || drag !== undefined) return
    ui.setPointerCapture(e.pointerId)
    drag = e.pointerId
    startX = e.clientX
    startLane = lane
  }
  function clampLane(value: number) {
    return Math.max(-1, Math.min(1, value))
  }
  ui.onpointermove = (e) => {
    if (e.pointerId === drag)
      lane = clampLane(
        startLane + Math.round((e.clientX - startX) / (innerWidth * 0.23)),
      )
  }
  ui.onpointerup = (e) => {
    if (e.pointerId !== drag) return
    drag = undefined
    if (Math.abs(e.clientX - startX) < 12)
      steer(startX < innerWidth / 2 ? -1 : 1)
  }
  ui.onlostpointercapture = () => (drag = undefined)
  function key(code: string) {
    if (code === 'ArrowLeft') steer(-1)
    if (code === 'ArrowRight') steer(1)
    if (code === 'Space') turbo()
  }
  function finish() {
    if (!kart) travel(id, theme === 4)
    resultScreen()
    say('冲过终点啦！' + ui.querySelector('strong')!.textContent)
    ;[523, 659, 784, 1047].forEach((hz, i) => tone(hz, 0.36, i * 0.14))
  }
  function resultScreen() {
    state = 'finished'
    setHeader(currentTrack().name, backToSetup(), setup)
    const place = 1 + world!.rivals.filter((r) => r.d > distance).length
    const result =
      mode === 1
        ? '收集了 ' + stars + ' 颗星星'
        : mode === 2
          ? '飞跃 ' + jumps + ' 次'
          : place === 1
            ? '冠军！'
            : '第 ' + place + ' 名'
    ui.innerHTML =
      '<div class="race-result"><b>🏆</b><strong>' +
      result +
      (kart ? ' · ⭐ ' + stars : '') +
      '</strong><div></div></div>'
    ui.querySelector('.race-result div')!.append(
      button('返回', '返回', setup),
      button('再跑一次', '再跑一次', start),
      button('换赛道', '换赛道', () => picker('选择赛道')),
    )
    for (let i = 0; i < 42; i++) {
      const paper = document.createElement('i')
      paper.style.left = Math.random() * 100 + '%'
      paper.style.background = 'hsl(' + i * 49 + ' 95% 65%)'
      paper.style.animationDelay = Math.random() * 1.4 + 's'
      ui.append(paper)
    }
  }
  function splash(symbol: string) {
    for (let i = -2; i <= 2; i++) {
      const particle = document.createElement('span')
      particle.className = 'race-particle'
      particle.textContent = symbol
      particle.style.left = 50 + x * 5 + '%'
      ui.append(particle)
      const motion = particle.animate(
        [
          { transform: 'scale(.4)', opacity: 1 },
          {
            transform:
              'translate(' +
              i * 6 +
              'vw,' +
              (-22 + Math.abs(i) * 7) +
              'vh) scale(1.2)',
            opacity: 0,
          },
        ],
        { duration: 540, easing: 'ease-out' },
      )
      motion.onfinish = () => particle.remove()
    }
  }
  let width = 0,
    height = 0
  function frame(dt: number) {
    if (!world || document.hidden) return
    if (state === 'setup' || state === 'picker' || state === 'finished') {
      if (width !== innerWidth || height !== innerHeight) {
        width = innerWidth
        height = innerHeight
        world.draw(
          state === 'finished' ? distance : 0,
          state === 'finished' ? x : 0,
          0,
          0,
          false,
          time,
        )
      }
      return
    }
    time += dt
    if (state === 'countdown') {
      const count = 3 - Math.floor(time / 0.8)
      if (count !== previousCount) {
        previousCount = count
        message.textContent = count > 0 ? String(count) : '出发！'
        tone(count > 0 ? 440 : 880, 0.28)
        if (!count) {
          state = 'running'
          engine(id)
          time = 0
        }
      }
    } else {
      if (time > 0.75 && message.textContent) message.textContent = ''
      cooldown = Math.max(0, cooldown - dt)
      boost = Math.max(0, boost - dt)
      air = Math.max(0, air - dt)
      boostKey.disabled = cooldown > 0
      const speed =
        world.length / (kart ? kartTracks[circuitIndex].seconds : 60)
      mud = Math.max(0, mud - dt)
      const advance = speed * dt * (boost > 0 ? 1.46 : mud > 0 ? 0.72 : 1)
      distance += advance
      x += (lane * 4.3 - x) * (1 - Math.exp(-dt * (theme === 3 ? 4 : 6)))
      for (const [i, other] of world.rivals.entries()) {
        const gap = other.d - distance
        const avoid = Math.abs(gap) < 12 && Math.abs(x - other.lane) < 2.9
        let target = other.lane
        if (avoid) {
          target = 0
          if (other.lane === 0) target = x >= 0 ? -4.3 : 4.3
        }
        if (kart) {
          const cones = world.items.find(
            (item) =>
              item.type === 'cones' &&
              item.d > other.d - 2 &&
              item.d < other.d + 20,
          )
          if (cones && Math.abs(cones.x - target) < 2.2) {
            const options = [-4.3, 0, 4.3].filter((l) => l !== cones.x)
            target =
              options.find((l) => Math.abs(gap) > 7 || Math.abs(l - x) > 2.7) ??
              options[0]
          }
        }
        other.x += (target - other.x) * (1 - Math.exp(-dt * 4))
        // Keep a small gap between two opponents using the same lane.
        const ahead = world.rivals.find(
          (r) =>
            r !== other &&
            Math.abs(r.x - other.x) < 2.6 &&
            r.d > other.d &&
            r.d - other.d < 4.4,
        )
        other.d +=
          speed *
          dt *
          (0.92 +
            (kart ? 0.054 + circuitIndex * 0.017 : 0) +
            i * 0.051 +
            0.064 * Math.sin(time * 0.66 + i) -
            Math.min(0.11, gap * 0.003))
        if (ahead) other.d = Math.min(other.d, ahead.d - 4.3)
        if (gap + advance > 0 && other.d <= distance) tone(660, 0.16)
      }
      for (const token of world.items) {
        if (
          token.taken ||
          distance < token.d - 1.4 ||
          distance - advance > token.d + 1.4
        )
          continue
        if (
          Math.abs(token.x - x) > (kart ? 2.12 : 2.55) &&
          !(mode === 2 && token.type === 'jump')
        )
          continue
        token.taken = true
        if (token.type === 'gate') {
          stars++
          boost = Math.max(boost, 1.35)
          tone(900, 0.18)
          tone(1250, 0.18, 0.1)
          splash('⭐')
          continue
        }
        if (token.type === 'cones') {
          boost = 0
          mud = 1.25
          tone(180, 0.18)
          splash('💨')
          continue
        }
        if (token.type === 'mud') {
          if (air === 0) {
            mud = 0.9
            tone(125, 0.18)
            splash('🟤')
          }
          continue
        }
        if (token.type === 'star') {
          stars++
          splash('⭐')
          tone(880, 0.19)
          tone(1175, 0.2, 0.08)
          if (mode === 1 && stars % 5 === 0) boost = 2.6
        } else if (token.type === 'boost') {
          boost = 1.8
          engine(id)
        } else {
          air = 1.25
          jumps++
          tone(560, 0.23)
          tone(840, 0.26, 0.16)
        }
      }
    }
    const airborne = 4 * 3.25 * (air / 1.25) * (1 - air / 1.25)
    world.draw(distance, x, lane - x / 4.3, airborne, boost > 0, time)
    const rank = 1 + world.rivals.filter((r) => r.d > distance).length
    const score =
      mode === 2
        ? '🚀 ' + jumps
        : world.rivals.length
          ? '🏁 ' + rank + '/4  ⭐ ' + stars
          : '⭐ ' + stars
    if (counter.textContent !== score) counter.textContent = score
    progress.style.width =
      Math.max(0, Math.min(100, (distance / world.length) * 100)) + '%'
    if (distance >= world.length + 1) finish()
  }
  return { open, close, frame, key }
}
