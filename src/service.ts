import { illustrate } from './actionArt'
import { guide } from './guidance'
import {
  levelOf,
  setLevel,
  hasTires,
  energyOf,
  electricTaxi,
} from './condition'
import { workshop, wheelIcon, wrench, battery } from './workshop'
import { setHeader, rememberHeader } from './header'
import { fleet, paintIndex, palette } from './fleet'
import { icon } from './icons'
import './service.css'

const titles = {
  parking: '快乐停车场',
  fuel: '快乐加油站',
  wash: '洗车站',
  tire: '轮胎服务站',
  repair: '汽车维修厂',
  charge: '汽车充电站',
}
type Stop = 'hub' | Exclude<keyof typeof titles, 'wash'>
const plug = `<svg viewBox="0 0 100 90" aria-hidden="true" fill="#e9fcff" stroke="#20415c" stroke-width="6" stroke-linejoin="round">
<path d="M55 9H95V36H55Z"/><path d="M25 8H70V41H43L27 84L6 76Z" fill="#26caa5"/><path d="M80 10V35M89 10V35M14 62L33 70"/><path d="M50 13L36 26H46L40 37L59 21H48Z" stroke="none" fill="white"/></svg>`

const nozzle = `<svg viewBox="0 0 100 90" aria-hidden="true" stroke="#203a57" stroke-linejoin="round" stroke-width="6">
<path d="M33 34 58 11H94" fill="none" stroke-width="12"/><path d="M33 34 58 11H94" fill="none" stroke="#d3e7ed" stroke-width="6"/>
<path d="M20 40H60V69H24Z" fill="#f9eeb9"/><path d="M35 44 45 60"/>
<path d="M7 77 19 27 41 16 60 36 34 43 22 81Z" fill="#ff653e"/></svg>`
export function setupService(
  preview: (id: number) => string,
  say: (s: string) => void,
  tone: (hz: number, d?: number, delay?: number) => void,
  wash: () => void,
  drive: (restart: () => void) => void,
  engine: (vehicleId: number) => void,
  home: () => void,
) {
  const ui = document.querySelector<HTMLElement>('#service')!
  const stage = ui.querySelector<HTMLElement>('.station')!
  const label = ui.querySelector<HTMLElement>('strong')!
  const action = ui.querySelector<HTMLButtonElement>('.service-action')!
  const controls = ui.querySelector<HTMLElement>('.service-controls')!
  let id = 0
  const promptButton = ui.querySelector<HTMLButtonElement>('.service-title')!
  let dispose = () => {}
  function prompt(
    title: string,
    speech: string,
    text = '',
    click?: () => void,
  ) {
    label.textContent = title
    promptButton.onclick = () => say(speech)
    action.hidden = !click
    illustrate(action, text)
    action.setAttribute('aria-label', text)
    action.onclick = click ?? null
    say(speech)
  }
  function vehicle(index: number) {
    const img = new Image()
    img.src = preview(index)
    img.draggable = false
    img.alt = fleet[index].name
    return img
  }
  let backLabel = '回小镇'
  let direct = false
  function open(selected: number, stop: Stop = 'hub', origin?: string) {
    if (origin) {
      backLabel = origin
      direct = stop !== 'hub'
    }
    dispose()
    action.onpointerdown = null
    action.onlostpointercapture = null
    dispose = () => {}
    delete action.dataset.demo
    id = selected
    ui.hidden = false
    ui.dataset.stop = stop
    stage.replaceChildren()
    controls.replaceChildren(action)
    const pressureOnly = direct && stop === 'tire'
    if (stop === 'hub') setHeader('汽车服务区', backLabel, home)
    else if (direct)
      setHeader(pressureOnly ? '轮胎气够吗' : titles[stop], backLabel, home)
    else setHeader(titles[stop], '回服务区', () => open(id, 'hub'))
    if (stop === 'parking') parking()
    else if (stop === 'fuel' || stop === 'charge') refuel(stop)
    else if (stop === 'tire' || stop === 'repair') {
      dispose = workshop(
        stage,
        pressureOnly ? 'pressure' : stop,
        vehicle(id),
        prompt,
        tone,
        () => engine(id),
        () => finish(() => open(id, stop)),
        id,
      )
    } else {
      prompt('汽车服务区', '选一家小店，照顾你的小汽车吧！')
      for (const [key, art] of [
        ['parking', '<b>P</b>'],
        ['fuel', nozzle],
        ['wash', icon('wash')],
        ['tire', wheelIcon],
        ['repair', wrench],
        ['charge', battery],
      ] as const) {
        if (key === 'tire' && !hasTires(id)) continue
        const name = titles[key]
        const button = document.createElement('button')
        button.className = 'station-shop ' + key
        button.setAttribute('aria-label', name)
        button.innerHTML = '<div>' + art + '</div><span>' + name + '</span>'
        button.onclick = () => (key === 'wash' ? wash() : open(id, key))
        stage.append(button)
      }
    }
  }
  function finish(replay: () => void) {
    tone(530)
    tone(680, 0.2, 0.12)
    tone(880, 0.3, 0.26)
    delete action.dataset.demo
    illustrate(action, '再玩一次')
    action.setAttribute('aria-label', '再玩一次')
    action.hidden = false
    action.onclick = replay
    const go = document.createElement('button')
    go.className = 'service-drive'
    illustrate(go, '去兜风')
    go.onclick = () => {
      const restoreHeader = rememberHeader()
      ui.hidden = true
      drive(() => {
        ui.hidden = false
        restoreHeader()
        replay()
      })
    }
    controls.append(go)
  }
  function parking() {
    stage.innerHTML = `<div class="lot"></div><div class="gate" aria-hidden="true"><i></i><b></b></div><button class="ticket" aria-label="取停车票"><i></i>P<span></span></button><button class="park-car" aria-label="我的车"></button>`
    const lot = stage.querySelector<HTMLElement>('.lot')!
    const car = stage.querySelector<HTMLButtonElement>('.park-car')!
    const ticket = stage.querySelector<HTMLButtonElement>('.ticket')!
    const gate = stage.querySelector<HTMLElement>('.gate')!
    const variants = document.createElement('div')
    variants.className = 'parking-modes'
    variants.hidden = true
    controls.append(variants)
    const occupied = [0, 2, 3]
    const neighbors = [6, 1, 5, 8].filter((other) => other !== id)
    const vacant = [1, 4, 5]
    const large = [1, 3, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16].includes(id)
    const matching = vacant[Math.floor(Math.random() * vacant.length)]
    let misses = 0
    let variant = 0
    function chooseVariant(index: number) {
      variant = index
      misses = 0
      guide(car, { voice: '把车拖到合适的空车位吧' })
      Array.from(variants.children).forEach((cell, i) =>
        cell.setAttribute('aria-pressed', String(i === index)),
      )
      const paint = paintIndex(id)
      vacant.forEach((position, i) => {
        const bay = bays[position]
        const correct = position === matching
        const big = correct ? large : !large
        bay.classList.remove('suggested')
        bay.style.background =
          index === 1
            ? palette[correct ? paint : (paint + 1 + i) % palette.length]
            : ''
        bay.textContent = index === 2 ? (big ? '🚌' : '🚗') : 'P'
        bay.style.fontSize = index === 2 ? (big ? '6vmin' : '4.5vmin') : ''
      })
      prompt(
        ['找空车位', '找相同颜色', '找合适大小'][index],
        [
          '点一个空车位，或者把汽车拖进去吧！',
          '看看你的车是什么颜色，找一样的车位。',
          large ? '大车停在大巴图案上。' : '小车停在小汽车图案上。',
        ][index],
      )
    }
    ;['自由停', '看颜色', '比大小'].forEach((name, index) => {
      const button = document.createElement('button')
      illustrate(button, name)
      button.onclick = () => chooseVariant(index)
      variants.append(button)
    })
    const bays = Array.from({ length: 6 }, (_, i) => {
      const bay = document.createElement('button')
      bay.disabled = true
      bay.setAttribute('aria-label', '车位' + (i + 1))
      if (occupied.includes(i))
        bay.append(vehicle(neighbors[occupied.indexOf(i)]))
      else bay.textContent = 'P'
      lot.append(bay)
      return bay
    })
    const lift = document.createElement('div')
    lift.className = 'floor-switch'
    lift.hidden = true
    stage.append(lift)
    let floor = 1
    const floors = ['地下', '一层', '二层']
    const colors = ['#4e517b', '#607c96', '#44988b']
    function changeFloor(next: number) {
      if (phase !== 'choose' || floor === next) return
      phase = 'lift'
      const rise = next > floor
      floor = next
      tone(400 + floor * 150)
      lot.animate(
        [
          { translate: '0 0' },
          { translate: rise ? '0 30%' : '0 -30%', opacity: 0 },
          { translate: rise ? '0 -30%' : '0 30%', opacity: 0 },
          { translate: '0 0' },
        ],
        { duration: 900 },
      )
      car.animate([{ rotate: '0deg' }, { rotate: '360deg' }], { duration: 900 })
      say('乘电梯去' + floors[floor])
      for (const [i, key] of Array.from(lift.children).entries())
        key.setAttribute('aria-pressed', String(i === floor))
      timer = window.setTimeout(() => {
        stage.style.backgroundColor = colors[floor]
        occupied.forEach((bay, i) =>
          bays[bay].replaceChildren(vehicle(neighbors[(i + floor + 2) % 3])),
        )
        timer = window.setTimeout(() => {
          phase = 'choose'
        }, 450)
      }, 450)
    }
    floors.forEach((name, i) => {
      const key = document.createElement('button')
      key.textContent = name
      key.setAttribute('aria-pressed', String(i === floor))
      key.onclick = () => changeFloor(i)
      lift.append(key)
    })
    car.append(vehicle(id))
    let phase = 'ticket'
    let timer = 0
    dispose = () => clearTimeout(timer)
    function move(left: number, top: number) {
      car.style.left = left + '%'
      car.style.top = top + '%'
    }
    function exit() {
      if (phase !== 'parked') return
      phase = 'exit'
      controls.replaceChildren(action)
      stage.style.backgroundColor = ''
      gate.classList.add('up')
      action.hidden = true
      ticket.classList.remove('active')
      car.classList.remove('parked')
      move(50, 50)
      engine(id)
      timer = window.setTimeout(() => {
        move(50, 121)
        timer = window.setTimeout(() => {
          gate.classList.remove('up')
          car.hidden = true
          prompt('一路顺风！', '停车成功，出发喽！')
          finish(() => open(id, 'parking'))
        }, 900)
      }, 750)
    }
    function park(i: number) {
      if (phase !== 'choose' || bays[i].disabled) return
      if (variant !== 0 && i !== matching) {
        move(50, 50)
        if (++misses < 2) {
          say(variant === 1 ? '看看车身的颜色' : '看看车位里的大小图案')
          return
        }
        bays[matching].classList.add('suggested')
        say('再试试这个亮起来的车位吧！')
        return
      }
      lift.hidden = true
      variants.hidden = true
      phase = 'parking'
      bays.forEach((b) => (b.disabled = true))
      delete car.dataset.demo
      const to = bays[i].getBoundingClientRect()
      const box = stage.getBoundingClientRect()
      move(
        ((to.left + to.width / 2 - box.left) * 100) / box.width,
        ((to.top + to.height / 2 - box.top) * 100) / box.height,
      )
      car.classList.add('parked')
      timer = window.setTimeout(() => {
        phase = 'parked'
        tone(620)
        tone(840, 0.2, 0.17)
        ticket.setAttribute('aria-label', '交还停车票')
        ticket.classList.add('active')
        car.animate(
          [{ filter: 'brightness(1.9)' }, { filter: 'brightness(1)' }],
          { duration: 350, iterations: 3 },
        )
        const find = document.createElement('button')
        find.className = 'service-drive'
        illustrate(find, '找车')
        find.onclick = () => {
          say('在' + floors[floor] + '，第' + (i + 1) + '个车位！')
          car.animate([{ scale: 1 }, { scale: 1.22 }, { scale: 1 }], {
            duration: 520,
            iterations: 3,
          })
          tone(660)
        }
        controls.append(find)
        prompt(
          floors[floor] + '停好啦！',
          '点停车票，抬起栏杆，开车出去。',
          '还票出场',
          exit,
        )
      }, 760)
    }
    function take() {
      if (phase === 'parked') return exit()
      if (phase !== 'ticket') return
      phase = 'enter'
      car.classList.add('moving')
      ticket.classList.remove('active')
      gate.classList.add('up')
      action.hidden = true
      tone(650)
      engine(id)
      timer = window.setTimeout(() => {
        move(50, 50)
        timer = window.setTimeout(() => {
          phase = 'choose'
          gate.classList.remove('up')
          bays.forEach((bay, i) => {
            bay.disabled = occupied.includes(i)
            bay.onclick = () => park(i)
          })
          lift.hidden = false
          variants.hidden = false
          chooseVariant(0)
        }, 850)
      }, 560)
    }
    ticket.onclick = take
    ticket.classList.add('active')
    prompt('点一下停车票', '点停车票，让栏杆抬起来吧！', '取票进场', take)
    car.onpointerdown = (e) => {
      if (!e.isPrimary || phase !== 'choose') return
      car.setPointerCapture(e.pointerId)
      car.classList.add('dragging')
    }
    car.onpointermove = (e) => {
      if (!car.hasPointerCapture(e.pointerId)) return
      const box = stage.getBoundingClientRect()
      move(
        ((e.clientX - box.left) * 100) / box.width,
        ((e.clientY - box.top) * 100) / box.height,
      )
    }
    car.onpointerup = (e) => {
      if (!car.hasPointerCapture(e.pointerId)) return
      car.classList.remove('dragging')
      const i = bays.findIndex((b) => {
        const r = b.getBoundingClientRect()
        return (
          !b.disabled &&
          Math.abs(e.clientX - r.left - r.width / 2) < r.width * 0.68 &&
          Math.abs(e.clientY - r.top - r.height / 2) < r.height * 0.72
        )
      })
      if (i < 0) {
        move(50, 50)
        say('找一找发光的空车位。')
      } else park(i)
    }
    car.onpointercancel = () => {
      car.classList.remove('dragging')
      move(50, 50)
    }
  }
  function visitStore(origin: 'fuel' | 'charge') {
    setHeader('便利店', '回' + titles[origin], () => open(id, origin))
    store()
  }
  function store() {
    dispose()
    action.onpointerdown = null
    action.onlostpointercapture = null
    controls.replaceChildren(action)
    stage.replaceChildren()
    prompt('选一个点心', '选一个喜欢的点心吧！')
    for (const [name, picture] of [
      ['苹果', '🍎'],
      ['牛奶', '🥛'],
      ['面包', '🍞'],
    ]) {
      const snack = document.createElement('button')
      snack.className = 'snack'
      snack.setAttribute('aria-label', name)
      snack.textContent = picture
      snack.onclick = () => {
        tone(620)
        stage.replaceChildren(snack)
        snack.disabled = true
        const card = document.createElement('button')
        card.className = 'snack active'
        card.innerHTML = '<span>★</span>'
        card.setAttribute('aria-label', '星星卡')
        stage.append(card)
        prompt('星星卡结账', '点一下星星卡，给点心结账！')
        card.onclick = () => {
          card.classList.remove('active')
          card.disabled = true
          card.textContent = '✓'
          prompt('拿好' + name + '！', '结账成功，拿好' + name + '吧！')
          finish(store)
        }
      }
      stage.append(snack)
    }
  }
  function refuel(stop: 'fuel' | 'charge') {
    const electric = stop === 'charge'
    // Service-area demonstrations leave the garage selection unchanged.
    const serviced = energyOf(id) === stop ? id : electric ? electricTaxi : 0
    const connector = electric ? '充电枪' : '油枪'
    const lid = electric ? '充电盖' : '油箱盖'
    stage.innerHTML = `<div class="pump"><div class="gauge"><i></i></div><output></output><b>${electric ? '⚡' : '⛽'}</b></div>
   <div class="fuel-car"><button class="cap" aria-label="${lid}"></button></div>
   <svg class="hose" aria-hidden="true"><path fill="none" stroke="#293e53" stroke-width="10" stroke-linecap="round"/></svg>
   <button class="nozzle" aria-label="${connector}">${electric ? plug : nozzle}</button>`
    const car = stage.querySelector<HTMLElement>('.fuel-car')!
    car.prepend(vehicle(serviced))
    const cap = stage.querySelector<HTMLButtonElement>('.cap')!
    const gun = stage.querySelector<HTMLButtonElement>('.nozzle')!
    const path = stage.querySelector<SVGPathElement>('.hose path')!
    const colors = document.createElement('div')
    colors.className = 'gun-colors'
    if (!electric) {
      stage.append(colors)
      for (const [name, color] of [
        ['红色油枪', '#ff653e'],
        ['蓝色油枪', '#44b8fa'],
      ]) {
        const key = document.createElement('button')
        key.setAttribute('aria-label', name)
        key.style.backgroundColor = color
        key.onclick = () => {
          gun.innerHTML = nozzle.replace('#ff653e', color)
          say(name)
        }
        colors.append(key)
      }
    }
    const gauge = stage.querySelector<HTMLElement>('.gauge i')!
    const readout = stage.querySelector('output')!
    const steps = electric
      ? [
          '停车熄火',
          '打开充电盖',
          '插入充电枪',
          '开始充电',
          '放回充电枪',
          '关好充电盖',
          '启动出发',
        ]
      : [
          '停车熄火',
          '打开油箱盖',
          '插入油枪',
          '加油',
          '放回油枪',
          '关好油箱盖',
          '启动出发',
        ]
    const tips = electric
      ? [
          '车停好啦，点一下熄火。',
          '点开车身上的充电盖。',
          '把充电枪拖到充电口，或者点一下充电枪。',
          '点一下开始充电，看看电池什么时候变满。',
          '充满啦，把充电枪放回去。',
          '点一下关好充电盖。',
          '准备好啦，开车出发！',
        ]
      : [
          '车停好啦，点一下熄火。',
          '点一下汽车上的油箱盖。',
          '把油枪拖到油箱口，或者点一下油枪。',
          '按住按钮加油，也可以点一下慢慢加。',
          '加满啦，把油枪放回去。',
          '点一下关好油箱盖。',
          '准备好啦，开车出发！',
        ]
    let step = 0,
      amount = levelOf(serviced, stop),
      frame = 0,
      timer = 0
    let origin: PointerEvent | undefined
    let dragging = false
    let held = false
    function position(x?: number, y?: number) {
      const box = stage.getBoundingClientRect()
      const port = cap.getBoundingClientRect()
      const attached = step === 3 || step === 4
      const left =
        x ??
        (attached
          ? port.left + port.width / 2 - box.left - gun.offsetWidth * 0.42
          : box.width * 0.275)
      const top =
        y ??
        (attached
          ? port.top + port.height / 2 - box.top + gun.offsetHeight * 0.36
          : box.height * 0.48)
      gun.style.left = left + 'px'
      gun.style.top = top + 'px'
      path.setAttribute(
        'd',
        `M${box.width * 0.175} ${box.height * 0.63} Q${box.width * 0.25} ${box.height * 1.08} ${left - gun.offsetWidth * 0.35} ${top + gun.offsetHeight * 0.32}`,
      )
    }
    const resize = new ResizeObserver(() => position())
    resize.observe(stage)
    dispose = () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      resize.disconnect()
      held = false
    }
    function level() {
      gauge.style.width = amount + '%'
      readout.textContent = Math.floor(amount) + '%'
    }
    function render() {
      level()
      colors.hidden = step > 2
      cap.classList.toggle('open', step >= 2 && step <= 5)
      cap.classList.toggle('active', step === 1 || step === 5)
      gun.classList.toggle('active', step === 2 || step === 4)
      cap.disabled = ![1, 2, 5].includes(step)
      gun.disabled = ![2, 4].includes(step)
      if (step === 2) guide(gun, { to: cap })
      if (step === 4)
        guide(gun, {
          to: () => {
            const r = stage.getBoundingClientRect()
            return [r.left + r.width * 0.275, r.top + r.height * 0.48]
          },
        })
      if (step === 3)
        guide(action, {
          gesture: '按住',
          voice: electric ? '按住充电' : '按住加油',
        })
      else delete action.dataset.demo
      position()
      prompt(
        [
          serviced === id ? '停车到位' : electric ? '出租车充电' : '小汽车加油',
          electric ? '找到充电口' : '油箱在车身侧面',
          electric ? '连接充电枪' : '把油枪拖到油箱口',
          electric ? '看看电量变化' : '按住加得更快',
          electric ? '电池充满啦！' : '油箱满啦！',
          connector + '已归位',
          '准备好啦！',
        ][step],
        step === 0 && serviced !== id
          ? (electric ? '给电动出租车充电。' : '给小汽车加油。') + tips[step]
          : tips[step],
        steps[step],
        advance,
      )
    }
    function fill() {
      if (frame || step !== 3) return
      delete action.dataset.demo
      const practice = amount === 100
      if (practice) amount = 0
      let last = performance.now()
      function tick(now: number) {
        const before = amount
        amount = Math.min(
          100,
          amount + Math.min(100, now - last) * (held ? 0.048 : 0.026),
        )
        if (!practice && Math.floor(before) !== Math.floor(amount))
          setLevel(serviced, stop, amount)
        last = now
        if (Math.floor(before / 10) !== Math.floor(amount / 10))
          tone(270 + amount * 3, 0.12)
        level()
        if (amount < 100) frame = requestAnimationFrame(tick)
        else {
          frame = 0
          step++
          render()
        }
      }
      frame = requestAnimationFrame(tick)
    }
    action.onpointerdown = (e) => {
      if (step === 3) {
        held = true
        action.setPointerCapture(e.pointerId)
        fill()
      }
    }
    action.onlostpointercapture = () => {
      if (held && step === 4) {
        action.onclick = null
        timer = window.setTimeout(() => (action.onclick = advance), 200)
      }
      held = false
    }
    function advance() {
      if (step === 3) return fill()
      if (step >= 7) return
      tone(390 + step * 45, 0.18)
      step++
      if (step < 7) return render()
      action.hidden = true
      engine(serviced)
      car.classList.add('leaving')
      timer = window.setTimeout(() => {
        if (electric) prompt('电量满格！', '充好电啦！')
        else prompt('加满啦！', '加好油啦！')
        finish(() => open(id, stop))
        const shop = document.createElement('button')
        shop.className = 'service-drive'
        illustrate(shop, '便利店')
        shop.onclick = () => visitStore(stop)
        controls.append(shop)
      }, 950)
    }
    cap.onclick = advance
    gun.onclick = () => {
      if (!dragging) advance()
    }
    gun.onpointerdown = (e) => {
      origin = e
      dragging = false
      if (step === 2 || step === 4) gun.setPointerCapture(e.pointerId)
    }
    gun.onpointermove = (e) => {
      if (!gun.hasPointerCapture(e.pointerId) || !origin) return
      if (
        Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY) <
          8 &&
        !dragging
      )
        return
      dragging = true
      const box = stage.getBoundingClientRect()
      position(e.clientX - box.left, e.clientY - box.top)
    }
    gun.onpointerup = (e) => {
      if (!dragging) return
      const box = stage.getBoundingClientRect()
      const port = cap.getBoundingClientRect()
      const x =
        step === 2 ? port.left + port.width / 2 : box.left + box.width * 0.275
      const y =
        step === 2 ? port.top + port.height / 2 : box.top + box.height * 0.48
      const tolerance = Math.max(
        52,
        gun.offsetWidth * 0.77,
        Math.min(box.width, box.height) * 0.17,
      )
      if (Math.hypot(e.clientX - x, e.clientY - y) <= tolerance) advance()
      else {
        position()
        say(step === 2 ? '对准车身的小圆盖' : '拖回左边的架子')
      }
    }
    gun.onpointercancel = () => {
      dragging = false
      position()
    }
    render()
  }
  return {
    open,
    close() {
      dispose()
      ui.hidden = true
      stage.replaceChildren()
      action.onpointerdown = null
      action.onlostpointercapture = null
    },
  }
}
