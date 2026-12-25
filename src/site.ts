import { describe, type Speak } from './english'
import { saveRoad, seeVehicle } from './progress'
import { placement } from './placement'
import { enableDragging } from './drag'
import { guide, completeAction, retryAction } from './guidance'
import { illustrate, actionArt } from './actionArt'
import { puzzle } from './puzzles'
import { setHeader } from './header'
import type { Destination } from './town'
import { setupBridge } from './bridge'
import { mineGame } from './mine'
import { buildingSteps, finishes, panelShift, panelX } from './house'
import { freePlay } from './freePlay'
import type { createCar } from './car'
import { fleet, paintIndex, palette } from './fleet'
import { icon } from './icons'
import { roadworks } from './roadworks'
import './site.css'

const jobs = [
  {
    id: 13,
    label: '挖土装车',
    speech: '挖掘机来啦！点点沙堆，给小货车装三铲土。',
    duration: 1.94,
  },
  {
    id: 11,
    label: '运土卸货',
    speech: '开动自卸车，把土倒在路上。',
    duration: 1.72,
  },
  {
    id: 10,
    label: '推平土堆',
    speech: '推土机准备好啦！向左推，把土推平。',
    duration: 1.12,
  },
  {
    id: 9,
    label: '铺好路边',
    speech: '转一转搅拌筒，把混凝土浇在路的两边。',
    duration: 1.48,
  },
  {
    id: 12,
    label: '把路压平',
    speech: '压路机向左开，压出平平的路。',
    duration: 1.25,
  },
  { id: 7, label: '吊装路牌', speech: '用吊钩提起星星路牌。', duration: 1.35 },
]
const craneSteps = ['吊起路牌', '移到路边', '放稳路牌']
const roadFinish = (jobs.length + 1) * 3

export function setupSite(
  car: ReturnType<typeof createCar>,
  preview: (id: number) => string,
  say: Speak,
  tone: (hz: number, duration?: number, delay?: number) => void,
  exit: () => void,
  effect: (id: number) => void,
) {
  const ui = document.querySelector<HTMLElement>('#site')!
  const main = ui.parentElement!
  const title = ui.querySelector<HTMLElement>(
    ':scope > .site-name .site-title',
  )!
  const line = ui.querySelector<HTMLElement>('.crew')!
  const action = ui.querySelector<HTMLButtonElement>('.work')!
  const again = ui.querySelector<HTMLButtonElement>('.again-site')!
  const feedback = ui.querySelector<HTMLElement>('.work-stars')!
  const hint = ui.querySelector<HTMLElement>('.guide')!
  const playfield = ui.querySelector<HTMLButtonElement>('.work-area')!
  const landing = placement(ui)
  const decorations = [
    '<rect x="12" y="4" width="32" height="48" rx="3" fill="#238bda"/><path fill="#aaf6ff" d="M18 10h20v14H18z"/><circle fill="#ffcb31" cx="36" cy="34" r="4"/>',
    '<rect x="4" y="5" width="48" height="46" rx="5" fill="#70deff"/><path d="M28 6v44M5 28h46" stroke="white" stroke-width="5"/>',
    '<path d="M28 26v26M28 48Q8 49 7 35Q22 34 28 48Q32 33 49 34Q47 49 28 48" fill="#67d550" stroke="#26944e"/><path d="M28 9a9 9 0 1 1 9 9a9 9 0 1 1-9 9a9 9 0 1 1-9-9a9 9 0 1 1 9-9" fill="#ff6573"/><circle cx="28" cy="18" r="7" fill="#ffdc49"/>',
  ]
  const pieces = decorations.map((art, i) => {
    const button = document.createElement('button')
    button.className = 'house-piece'
    button.hidden = true
    button.setAttribute('aria-label', finishes[i])
    button.innerHTML = `<svg viewBox="0 0 56 56" stroke="#21466b" stroke-width="2">${art}</svg>`
    ui.append(button)
    function choose() {
      if (!world || moving || gesture || button.hidden) return
      const order = world.house.order
      const current = step()
      const at = order.indexOf(i)
      if (at <= current) return
      order[at] = order[current]
      order[current] = i
      refresh()
    }
    button.addEventListener('pointerdown', (e) => {
      if (e.isPrimary) choose()
    })
    button.onclick = () => {
      choose()
      start()
    }
    enableDragging(button, landing.slot, start)
    return button
  })
  const panel = ui.querySelector<HTMLElement>('.machine-controls')!
  const houseTools = ui.querySelector<HTMLElement>('.house-tools')!
  let building = false
  let finish = roadFinish
  function loadTask(home: boolean) {
    building = home
    finish = home ? buildingSteps.length * 3 : roadFinish
    progress = 0
  }
  houseTools.querySelectorAll('button').forEach((button, i) => {
    button.onclick = () => {
      if (!world) return
      if (i === 4) {
        const name = world.house.changeType()
        button.textContent = name + ' ↻'
        say(name)
      } else if (i === 3) world.house.light()
      else {
        world.house.repaint(i)
        button.style.setProperty('--paint', world.house.colors[i])
      }
      main.classList.toggle('evening', world.house.lit)
      if (progress === finish) world.house.save()
      tone(440 + 90 * i, 0.2)
      lastDraw = ''
    }
  })
  const manual = freePlay(panel, tone)
  panel.addEventListener('pointerdown', () => {
    idle = 0
  })
  let freeIndex: number | undefined
  panel.querySelector('.tool')!.addEventListener('click', () => {
    if (freeIndex !== undefined) effect(jobs[freeIndex].id)
  })
  function switchMode(index?: number) {
    freeIndex = index
    moving = false
    part = 0
    gesture = undefined
    action.disabled = false
    ui.querySelectorAll('.paper').forEach((node) => node.remove())
    refresh()
  }
  let world: ReturnType<typeof roadworks> | undefined
  let progress = 0
  let driver = 0
  let part = 0
  let moving = false
  let idle = 0
  let gesture: PointerEvent | undefined
  let travel = 0
  let dragStartStep = 0
  let message = ''
  let clock = 0
  let lastDraw = ''
  const job = () => Math.floor(progress / 3)
  const step = () => progress % 3

  const bridgeUI = ui.querySelector<HTMLElement>('#bridge')!
  const bridge = setupBridge(car, say, tone, exit)
  const mine = mineGame(car, say, tone)
  const mineUI = ui.querySelector<HTMLElement>('#mine')!
  const repair = document.createElement('button')
  repair.className = 'side-quest'
  illustrate(repair, '拼小路')
  ui.append(repair)
  repair.onclick = () => {
    if (!moving) puzzle(false, say, tone, refresh)
  }
  const fossil = document.createElement('button')
  fossil.className = 'side-quest'
  illustrate(fossil, '拼化石')
  mineUI.append(fossil)
  const mineHeader = () => setHeader('矿山寻宝', '返回上一级', exit)
  fossil.onclick = () => puzzle(true, say, tone, mineHeader)
  again.onclick = () => {
    progress = 0
    if (building)
      houseTools.querySelector('button:last-child')!.textContent =
        world!.house.reset() + ' ↻'
    refresh()
  }
  function refresh() {
    const free = freeIndex !== undefined
    setHeader(
      building ? '盖房子' : free ? '工程车自由玩' : '快乐修路',
      '返回上一级',
      exit,
    )
    const index = freeIndex ?? job()
    panel.hidden = !free
    ui.classList.toggle('manual', free)
    const task = jobs[index]
    line.hidden = building
    repair.hidden = free || building
    illustrate(again, building ? '再盖一次' : '再修一次')
    houseTools.hidden = !building
    const windowReady = 16 + world!.house.order.indexOf(1)
    houseTools.querySelectorAll('button').forEach((button, i) => {
      button.hidden = progress < [9, 12, 15, windowReady, 0][i]
      if (i < 3) button.style.setProperty('--paint', world!.house.colors[i])
    })
    const positions = [
      [51, 59],
      [69 - step() * 21, 56],
      [76 - step() * 20, 62],
      [79 - step() * 20, 56],
      [74 - step() * 20, 63],
      [step() === 2 ? 23 : 61, 51],
      [83 - step() * 20, 58],
    ]
    const [left, top] = positions[index] ?? [50, 50]
    hint.style.left = left + '%'
    hint.style.top = top + '%'
    hint.dataset.direction =
      index === 0 || (index === 5 && step() === 0)
        ? 'up'
        : index === 5 && step() === 2
          ? 'down'
          : 'left'
    ui.classList.remove('hint')
    const done = !free && progress === finish
    const actor = building
      ? index < 5
        ? buildingSteps[index][0]
        : driver
      : (task?.id ?? driver)
    const piece = world!.house.order[step()]
    const skill =
      (building ? 'house:' : 'road:') +
      index +
      (index === 5 ? ':' + (building ? piece : step()) : '')
    if (!free && !done && (!building || index < 5)) seeVehicle(actor)
    car.select(actor)
    car.paint.color.set(palette[paintIndex(actor)])
    ui.classList.toggle('finished', done)
    main.classList.toggle('evening', building && world!.house.lit)
    again.hidden = !done
    if (done) {
      for (let i = 0; i < 30; i++) {
        const paper = document.createElement('i')
        paper.className = 'paper'
        paper.style.background = [
          '#ff624b',
          '#ffc726',
          '#268bdf',
          '#54d680',
          '#b76bea',
        ][i % 5]
        paper.style.left = ((i * 17) % 99) + '%'
        paper.style.animationDelay = (i % 7) * 0.13 + 's'
        paper.onanimationend = () => paper.remove()
        ui.append(paper)
      }
    }
    action.hidden = done || free
    playfield.disabled = done && !building
    feedback.hidden = done || free
    let label = index === 5 ? craneSteps[step()] : (task?.label ?? '开上新路')
    message =
      task?.speech ??
      '路修好啦！开上你的' + fleet[driver].name + '，去接星星吧！'
    if (index === 5 && step() > 0)
      message = step() === 1 ? '把路牌移到柱子上方。' : '轻轻放下，把路牌装好。'
    if (done) message = '通车啦！你和六辆工程车一起修好了星星路！'
    title.textContent = done
      ? '星星路通车啦！'
      : task
        ? fleet[actor].name
        : '试车啦！'
    if (building) {
      const phase = buildingSteps[index]
      label = index === 5 ? finishes[piece] : (phase?.[1] ?? '新家落成')
      message = done
        ? '新家盖好啦！试试换个颜色，点亮窗户吧！'
        : index === 5
          ? label + '吧！'
          : phase[2]
      title.textContent = done
        ? '新家盖好啦！'
        : index < 5
          ? fleet[actor].name
          : '装饰新家'
      hint.style.left = index >= 3 ? '39%' : '50%'
      hint.dataset.direction =
        index === 0 ? 'up' : index === 5 ? 'left' : 'right'
    }
    landing.hide()
    for (const button of pieces) button.hidden = true
    if (building && (index === 3 || index === 4)) {
      const wall = index === 3
      message = wall ? '把墙板拖到绿框里吧' : '把屋顶拖到绿框里吧'
      landing.show(
        action,
        -1.9 + panelX(index, step()),
        wall ? 1.35 : 2.64 + step() * 0.38,
        wall ? 1.62 : 5.5 - step() * 1.41,
        wall ? 2.3 : 0.85,
        panelShift,
        0.6,
        15.7,
        12.8,
        skill,
      )
    } else if (building && index === 5) {
      pieces.forEach((button, i) => {
        button.hidden = world!.house.order.indexOf(i) < step()
        button.style.setProperty('--piece', String(i))
      })
      message = ['把门拖到房子中间', '把窗户拖到墙上', '把花种到门前吧'][piece]
      landing.show(
        action,
        -1.9,
        [0.8, 1.1, -0.2][piece],
        [1.5, 4.6, 5.5][piece],
        [2, 1.3, 1][piece],
        0,
        0,
        15.7,
        9.4,
        skill,
      )
      guide(action, {
        skill,
        from: pieces[piece],
        to: landing.slot,
        voice: message,
      })
    }
    const gesture =
      index === (building ? 2 : 3)
        ? 'rotate'
        : hint.dataset.direction === 'up'
          ? '↑'
          : hint.dataset.direction === 'down'
            ? '↓'
            : hint.dataset.direction === 'right'
              ? '→'
              : '←'
    if (!done && !free && landing.slot.hidden)
      guide(action, {
        skill,
        from: () => [
          (parseFloat(hint.style.left) * innerWidth) / 100,
          (parseFloat(hint.style.top) * innerHeight) / 100,
        ],
        gesture,
      })
    const gestureArt = {
      rotate: '搅拌',
      '↑': '举高',
      '↓': '放下拖臂',
      '←': '向左',
      '→': '向右',
    }[gesture]
    if (!building && !free && (index === 2 || index === 4)) {
      const roadPoint = (x: number): [number, number] => [
        innerWidth / 2 + x * Math.min(innerWidth / 15.7, innerHeight / 9.4),
        innerHeight * 0.59,
      ]
      guide(action, {
        skill,
        from: () => roadPoint(5.32 - step() * 3.45),
        to: () => roadPoint(-5),
        voice: '按住车，一直往左拖吧',
      })
    }
    const picture =
      building && index === 5
        ? pieces[piece].innerHTML
        : index === 6
          ? icon('drive')
          : actionArt(gestureArt)
    action.innerHTML = picture + '<span>' + label + '</span>'
    playfield.setAttribute(
      'aria-label',
      building && done ? '点亮小屋' : label + '操作区',
    )
    for (const [i, cell] of Array.from(line.children).entries()) {
      cell.classList.toggle('passed', !free && i < index)
      cell.classList.toggle('working', i === index)
    }
    feedback.replaceChildren()
    for (let i = 0; i < 3; i++) {
      const star = document.createElement('span')
      star.textContent = '★'
      if (i < step()) star.className = 'won'
      feedback.append(star)
    }
    if (free) {
      message = fleet[actor].name + '，' + manual.select(index)
      playfield.setAttribute('aria-label', '自由操作' + fleet[actor].name)
    }
    if (free || !step() || index === 5) say(message)
    idle = 0
    lastDraw = ''
  }
  function open(selected: number, stop?: Destination) {
    main.classList.remove('evening')
    freeIndex = undefined
    ui.classList.toggle('road', stop === 'road')
    driver = selected
    loadTask(stop === 'house')
    part = 0
    moving = false
    gesture = undefined
    action.disabled = false
    world ??= roadworks(car)
    if (building) {
      houseTools.querySelector('button:last-child')!.textContent =
        world.house.reset() + ' ↻'
    }
    world.root.visible = false
    line.replaceChildren()
    for (const task of jobs) {
      const cell = document.createElement('button')
      cell.disabled = stop !== 'free'
      if (stop === 'free') cell.onclick = () => switchMode(jobs.indexOf(task))
      const image = new Image()
      image.alt = fleet[task.id].name
      image.src = preview(task.id)
      cell.append(image)
      line.append(cell)
    }
    world.root.visible = true
    ui.hidden = false
    ui.classList.remove('finished', 'manual')
    if (stop === 'mine') {
      world.root.visible = false
      mineUI.hidden = false
      mineHeader()
      mine.openDigging()
    } else if (stop === 'bridge') {
      world.root.visible = false
      bridge.open(driver, '返回上一级')
    } else if (stop === 'free') switchMode(0)
    else refresh()
  }
  function close() {
    if (!mineUI.hidden) {
      mine.close()
      mineUI.hidden = true
    }
    landing.hide()
    bridge.close()
    if (world) world.root.visible = false
    ui.hidden = true
    ui.querySelectorAll('.paper').forEach((node) => node.remove())
    gesture = undefined
    moving = false
    ui.classList.remove('hint')
  }
  function start() {
    if (gesture) return
    if (building && progress === finish) {
      houseTools.querySelectorAll('button')[3].click()
      return
    }
    if (progress === finish || moving) return
    idle = 0
    if (building && job() >= 5) {
      tone(620)
      const item = world!.house.order[step()]
      describe(say, ['Door', 'Windows', 'Flowers'][item])
    } else {
      const actor = building
        ? buildingSteps[job()][0]
        : (jobs[job()]?.id ?? driver)
      effect(actor)
      // Let the first instruction finish before naming a tool on its second pass.
      if (step() === 1 && job() < 5) describe(say, fleet[actor].english)
    }
    completeAction(action)
    landing.hide(true)
    for (const button of pieces) button.hidden = true
    moving = true
    action.disabled = true
  }
  action.onclick = start
  playfield.onpointerdown = (e) => {
    if (moving || !e.isPrimary || gesture) return
    playfield.setPointerCapture(e.pointerId)
    gesture = e
    dragStartStep = step()
    if (freeIndex !== undefined) manual.begin()
    travel = 0
    idle = 0
  }
  playfield.onpointermove = (e) => {
    if (gesture?.pointerId !== e.pointerId) return
    const dx = e.clientX - gesture.clientX,
      dy = e.clientY - gesture.clientY
    const distance = Math.hypot(dx, dy)
    if (freeIndex !== undefined) {
      travel = Math.max(travel, distance)
      if (distance > 7) manual.drag(dx, dy)
      return
    }
    // A long stroke can cover the whole road without lifting the finger.
    if (!building && (job() === 2 || job() === 4)) {
      const unit = Math.min(innerWidth / 15.7, innerHeight / 9.4)
      const distanceInTiles = -dx / (3.45 * unit)
      const count = Math.min(
        2.99,
        Math.max(step(), dragStartStep + distanceInTiles),
      )
      while (count >= step() + 1) {
        completeAction(action)
        progress++
        tone(530 + step() * 115, 0.15)
        refresh()
      }
      part = count - step()
      return
    }
    // The mixer accepts circular rubbing; the other tools follow the finger back and forth.
    if (job() === (building ? 2 : 3)) {
      travel += Math.hypot(e.movementX, e.movementY)
      travel = Math.max(travel, distance)
    } else if (building && (job() === 3 || job() === 4)) {
      const unit = Math.min(innerWidth / 15.7, innerHeight / 12.8)
      part = Math.min(
        0.98,
        Math.max(0, (dx + Math.max(0, dy)) / (-panelShift * unit)),
      )
      return
    } else {
      const direction = hint.dataset.direction
      travel =
        direction === 'up'
          ? -dy
          : direction === 'down'
            ? dy
            : direction === 'right'
              ? dx
              : -dx
    }
    const range = Math.min(innerWidth * 0.27, innerHeight * 0.38)
    part = Math.max(0, Math.min(0.96, travel / range))
  }
  function release(e: PointerEvent) {
    if (gesture?.pointerId !== e.pointerId) return
    const distance = Math.hypot(
      e.clientX - gesture.clientX,
      e.clientY - gesture.clientY,
    )
    gesture = undefined
    if (freeIndex !== undefined) {
      if (travel <= 7 && e.type === 'pointerup') {
        manual.toggle()
        effect(jobs[freeIndex].id)
      }
      return
    }
    if (e.type === 'pointercancel' || (distance > 9 && part < 0.33)) {
      part = 0
      if (e.type === 'pointerup') retryAction(action)
      return
    }
    start()
  }
  playfield.onpointerup = release
  playfield.onpointercancel = release
  playfield.onclick = (e) => {
    if (!e.detail) freeIndex === undefined ? start() : manual.toggle()
  }
  function frame(dt: number) {
    if (!world || document.hidden || ui.inert) return
    clock += dt
    if (!bridgeUI.hidden) {
      bridge.frame(dt, clock)
      return
    }
    if (!mineUI.hidden) {
      mine.frame(dt, clock)
      return
    }
    if (freeIndex !== undefined) {
      idle += dt
      ui.classList.toggle('hint', idle > 5 && idle < 8 && !gesture)
      hint.style.left = '55%'
      hint.style.top = '53%'
      hint.dataset.direction =
        freeIndex === 2 || freeIndex === 4 ? 'left' : 'up'
      const pose = manual.frame(dt)
      const key = [
        freeIndex,
        pose.travel,
        pose.lift,
        pose.loads,
        pose.carrying,
        pose.drop,
        pose.worked.size,
        innerWidth,
        innerHeight,
      ].join('/')
      const spinning = (freeIndex === 3 || freeIndex === 4) && pose.lift > 0
      if (!spinning && key === lastDraw) return
      lastDraw = key
      world.draw(freeIndex, 0, 0, dt, clock, pose)
      return
    }
    idle += dt
    if (moving) {
      part += dt / (jobs[job()]?.duration ?? 1.7)
      if (part >= 1) {
        progress++
        part = 0
        // One continuous test drive collects all three stars.
        moving = !building && job() === jobs.length && step() !== 0
        action.disabled = moving
        if (progress === finish) {
          if (building) world.house.save()
          else saveRoad()
        }
        tone(530 + step() * 115, 0.21)
        if (!step()) {
          tone(785, 0.24, 0.11)
          tone(1046, 0.25, 0.25)
        }
        refresh()
      }
    }

    const pose = [
      progress,
      part,
      innerWidth,
      innerHeight,
      Math.floor(clock / 0.1) % 46 === 0,
    ].join('/')
    if (pose === lastDraw && (building || job() !== jobs.length)) return
    lastDraw = pose
    const scene = building ? [0, 1, 3, 5, 5, 7, 7][job()] : job()
    world.draw(
      scene,
      step(),
      part,
      dt,
      clock,
      undefined,
      building ? job() : undefined,
    )
  }
  function invalidate() {
    lastDraw = ''
  }
  return { open, close, frame, invalidate }
}
