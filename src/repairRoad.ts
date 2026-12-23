import { enableDragging } from './drag'
import { celebrate, guide } from './guidance'
import { completedHouse } from './progress'
import { homeArt } from './town'
import './repairRoad.css'

// Five columns, counted from the top left. Each gap has a different pair
// of entrances, so a piece always fits exactly one place, in either order.
const routes = [
  { path: [15, 16, 11, 6, 7, 8, 9], gaps: [16, 6, 8] },
  { path: [10, 11, 16, 17, 18, 13, 8, 9], gaps: [11, 18, 8] },
  { path: [15, 16, 17, 12, 7, 8, 9], gaps: [16, 12, 7] },
  { path: [5, 6, 11, 16, 17, 18, 13, 8, 9], gaps: [6, 17, 13] },
]

const x = (cell: number) => 70 + (cell % 5) * 100
const y = (cell: number) => 70 + Math.floor(cell / 5) * 100

// The road, the cutouts, the loose pieces and the car all use the same curves.
function section(path: number[], index: number) {
  const cell = path[index]
  const before = path[index - 1] ?? cell
  const after = path[index + 1] ?? cell
  const startX = (x(before) + x(cell)) / 2
  const startY = (y(before) + y(cell)) / 2
  const endX = (x(after) + x(cell)) / 2
  const endY = (y(after) + y(cell)) / 2
  const curve = `M${startX} ${startY} Q${x(cell)} ${y(cell)} ${endX} ${endY}`
  const name =
    startX === endX
      ? '竖着的直路'
      : startY === endY
        ? '横着的直路'
        : (Math.min(startX, endX) < x(cell) ? '左' : '右') +
          (Math.min(startY, endY) < y(cell) ? '上' : '下') +
          '弯路'
  return { curve, name }
}

function pavement(curve: string) {
  return `<g fill="none">
    <path d="${curve}" stroke="#fff9dc" stroke-width="68"/>
    <path d="${curve}" stroke="#566f8b" stroke-width="57"/>
    <path d="${curve}" stroke="#fff" stroke-width="5" stroke-dasharray="14 12"/>
  </g>`
}

function village(path: number[]) {
  const home = completedHouse() ?? {
    colors: ['#ffe2a1', '#f8694d', '#966142'],
    lit: false,
    type: 0,
  }
  return `<defs>
    <g id="orchard">
      <ellipse cy="29" rx="34" ry="10" fill="#67af56"/>
      <rect x="-6" y="-1" width="12" height="33" rx="5" fill="#b36b39"/>
      <ellipse cy="-8" rx="28" ry="36" fill="#159569"/>
      <ellipse cx="-4" cy="-16" rx="23" ry="28" fill="#46c467"/>
      <ellipse cx="-10" cy="-25" rx="12" ry="13" fill="#83e06e"/>
      <circle cx="9" cy="-15" r="5" fill="#ff6652"/>
      <circle cx="-14" cy="-6" r="5" fill="#ffcf3f"/>
    </g>
    <g id="bloom" fill="#fff9d7">
      <path stroke="#6eb14e" stroke-width="5" d="M0 0V17m0 0l-9-7m9 7l9-7"/>
      <circle cx="-5" r="5"/><circle cx="5" r="5"/><circle cy="-5" r="5"/><circle cy="5" r="5"/>
      <circle r="4" fill="#ffa831"/>
    </g>
    <pattern id="meadow" width="65" height="53" patternUnits="userSpaceOnUse">
      <path d="M9 10l4 6 5-7" fill="none" stroke="#90d56c" stroke-width="4" stroke-linecap="round"/>
      <circle cx="48" cy="36" r="3" fill="#d3ef83"/>
    </pattern>
  </defs>
  <rect width="540" height="440" rx="40" fill="#a8e577"/>
  <rect width="540" height="440" rx="40" fill="url(#meadow)"/>
  <path d="M24 70Q40 21 115 35T238 30Q298 31 265 67T144 90Q114 78 75 94T24 70" fill="#55c8e8" stroke="#fff0a8" stroke-width="9"/>
  <path d="M55 68h23m12-10h32m65 4h25" fill="none" stroke="#abf1ff" stroke-width="6" stroke-linecap="round"/>
  <g transform="translate(151 56)"><ellipse rx="17" ry="11" fill="#ffbf20"/><circle cx="12" cy="-10" r="11" fill="#ffda33"/><circle cx="16" cy="-13" r="2"/><path fill="#ff7831" d="M21-11L32-7L21-4Z"/></g>
  <g transform="translate(280 73) scale(.83)"><use href="#orchard"/></g>
  <use href="#orchard" x="343" y="64"/>
  <use href="#bloom" x="386" y="86"/>
  <path d="M470 98V166" stroke="#ffe6a0" stroke-width="38"/>
  <g transform="translate(402 28) scale(1.04)">${homeArt(home)}</g>
  ${[5, 10, 12, 13, 14, 15, 17, 18, 19]
    .filter((cell) => !path.includes(cell))
    .map(
      (cell, i) =>
        `<g transform="translate(${x(cell)} ${y(cell)})">${
          i % 3 === 1
            ? '<use href="#bloom" x="-16" y="-8"/><use href="#bloom" x="14" y="9"/>'
            : '<use href="#orchard"/><use href="#bloom" x="-29" y="19"/>'
        }</g>`,
    )
    .join('')}`
}

const car = `<g class="road-runner">
  <rect x="-33" y="-20" width="66" height="40" rx="15" fill="#ffbe24" stroke="#a8652b" stroke-width="3"/>
  <rect x="-24" y="-17" width="43" height="34" rx="8" fill="#245570"/>
  <path fill="#8ce7ff" d="M10-14H15Q20 0 15 14H10ZM-14-13H-20V13H-14Z"/>
  <rect x="-13" y="-14" width="23" height="28" rx="4" fill="#ffdc51"/>
  <path stroke="#fffceb" stroke-width="5" stroke-linecap="round" d="M29-12v6m0 12v6"/>
  <path stroke="#ed4e37" stroke-width="4" stroke-linecap="round" d="M-30-11v5m0 12v5"/>
</g>`

export function repairRoad(
  board: HTMLElement,
  tools: Element,
  round: number,
  say: (message: string) => void,
  tone: (hz: number) => void,
  finish: () => void,
) {
  board.className = 'repair-map'
  tools.className = 'road-tray'
  const { path, gaps } = routes[round % routes.length]
  const showShape = round % routes.length === 0
  const road = path.map((_, i) => section(path, i))
  const route = road.map((part) => part.curve).join(' ')
  board.innerHTML = `<svg aria-hidden="true" viewBox="0 0 540 440">
    ${village(path)}
    <path d="${route}" stroke="#73b85f" stroke-width="74" transform="translate(0 4)" fill="none" stroke-linecap="round"/>
    <circle cx="${x(path[0])}" cy="${y(path[0])}" r="34" fill="#fff9dc"/>
    <circle cx="470" cy="170" r="34" fill="#fff9dc"/>
    <g stroke-linecap="round"><path d="${route}" fill="none" stroke="#fff9dc" stroke-width="68"/>
    <path class="car-track" d="${route}" fill="none" stroke="#566f8b" stroke-width="57"/></g>
    <path d="${route}" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="14 12"/>
    ${car}</svg>`
  const track = board.querySelector<SVGPathElement>('.car-track')!
  const runner = board.querySelector<SVGGElement>('.road-runner')!
  const length = track.getTotalLength()
  // Stop on the last intact section, even when the far end was fixed first.
  const measure = track.cloneNode(false) as SVGPathElement
  const slots = gaps.map((cell) => {
    const index = path.indexOf(cell)
    const { curve, name } = road[index]
    measure.setAttribute(
      'd',
      road
        .slice(0, index)
        .map((part) => part.curve)
        .join(' '),
    )
    const stop = Math.max(0, measure.getTotalLength() - 50)
    const viewBox = [x(cell) - 50, y(cell) - 50, 100, 100].join(' ')
    const hole = document.createElement('button')
    hole.className = 'road-gap'
    if (!showShape) hole.classList.add('ends-only')
    hole.style.left = ((x(cell) - 50) / 540) * 100 + '%'
    hole.style.top = ((y(cell) - 50) / 440) * 100 + '%'
    hole.setAttribute('aria-label', '缺口：' + name)
    hole.innerHTML = `<svg aria-hidden="true" viewBox="${viewBox}" fill="none">
      <path pathLength="100" d="${curve}" stroke="#fbd183" stroke-width="68"/>
      <path pathLength="100" d="${curve}" stroke="#a56940" stroke-width="57"/>
      <path d="${curve}" stroke="#ffde9b" stroke-width="5" stroke-dasharray="10 12"/></svg>`
    board.append(hole)
    const piece = document.createElement('button')
    piece.className = 'road-tile'
    piece.setAttribute('aria-label', name)
    piece.innerHTML = `<svg aria-hidden="true" viewBox="${viewBox}">${pavement(curve)}</svg>`
    return { hole, piece, stop }
  })

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let distance = 0
  let destination = 0
  let frame = 0
  let previous = 0
  function drive(now: number) {
    distance = reducedMotion.matches
      ? destination
      : Math.min(
          destination,
          distance + Math.max(0, Math.min(50, now - previous)) * 0.29,
        )
    previous = now
    const point = track.getPointAtLength(distance)
    const nose = track.getPointAtLength(Math.min(length, distance + 1))
    const angle =
      distance === length
        ? 0
        : (Math.atan2(nose.y - point.y, nose.x - point.x) * 180) / Math.PI
    runner.setAttribute(
      'transform',
      `translate(${point.x} ${point.y}) rotate(${angle})`,
    )
    if (distance < destination) frame = requestAnimationFrame(drive)
    else {
      frame = 0
      if (distance === length) finish()
    }
  }
  function advance() {
    destination = slots.find((slot) => !slot.hole.hidden)?.stop ?? length
    if (!frame) {
      previous = performance.now()
      drive(previous)
    }
  }

  let picked: HTMLButtonElement | undefined
  let misses = 0
  function select(button?: HTMLButtonElement) {
    picked = button
    for (const { piece, hole } of slots) {
      piece.setAttribute('aria-pressed', String(piece === button))
      hole.setAttribute('aria-pressed', String(hole === button))
      piece.classList.remove('suggested')
      delete hole.dataset.demo
    }
    const target =
      slots.find((s) => s.piece === picked || s.hole === picked) ??
      slots.find((s) => !s.hole.hidden)
    if (!target) return
    if (misses >= 2) target.piece.classList.add('suggested')
    guide(target.hole, {
      from: target.piece,
      to: target.hole,
      voice: '把这块路拖到这里吧。',
    })
  }
  function fit(piece: HTMLButtonElement, hole: HTMLButtonElement) {
    if (piece.disabled || hole.hidden) return
    const slot = slots.find((s) => s.hole === hole)!
    if (piece !== slot.piece) {
      misses++
      hole.classList.remove('ends-only')
      select(hole)
      say('看看两头，换一块试试。')
      if (!reducedMotion.matches)
        piece.animate(
          [
            { translate: '-5px 0' },
            { translate: '5px 0' },
            { translate: '0 0' },
          ],
          { duration: 220 },
        )
      return
    }
    celebrate(hole)
    hole.hidden = true
    piece.disabled = true
    piece.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 100 100"><path d="M25 51L43 68L77 30" stroke="#269a70" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>'
    misses = 0
    select()
    tone(500 + slots.filter((s) => s.hole.hidden).length * 90)
    advance()
  }
  for (const { piece, hole } of slots) {
    piece.onclick = () => {
      if (picked?.classList.contains('road-gap')) fit(piece, picked)
      else select(picked === piece ? undefined : piece)
    }
    hole.onclick = () => {
      if (picked?.classList.contains('road-tile')) fit(picked, hole)
      else select(picked === hole ? undefined : hole)
    }
    enableDragging(piece, board, (event) => {
      let nearest: HTMLButtonElement | undefined
      let best = Infinity
      for (const slot of slots) {
        if (slot.hole.hidden) continue
        const rect = slot.hole.getBoundingClientRect()
        const distance = Math.hypot(
          event.clientX - rect.left - rect.width / 2,
          event.clientY - rect.top - rect.height / 2,
        )
        if (distance < best && distance < rect.width * 0.8) {
          nearest = slot.hole
          best = distance
        }
      }
      if (nearest) fit(piece, nearest)
    })
  }
  const order = round % 2 === 0 ? [2, 0, 1] : [1, 2, 0]
  tools.append(...order.map((i) => slots[i].piece))
  select()
  advance()
  say(
    showShape
      ? '找到一样的路，帮小车开回家吧！'
      : '看看路的两头，把它们接起来吧！',
  )
  return () => cancelAnimationFrame(frame)
}
