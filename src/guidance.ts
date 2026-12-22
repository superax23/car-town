import './guidance.css'
import { hintDelay, practice } from './progress'

type Point = [number, number]
type Anchor = Element | (() => Point)
type Demo = {
  skill?: string
  prompted?: boolean
  from?: Anchor
  to?: Anchor
  gesture?: '↑' | '↓' | '→' | '←' | '按住' | 'rotate' | 'wipe'
  voice?: string
}
const steps = new WeakMap<HTMLElement, Demo>()
export function guide(node: HTMLElement, demo: Demo = {}) {
  steps.set(node, demo)
  node.dataset.demo = ''
}
export function retryAction(node: HTMLElement) {
  const demo = steps.get(node)
  if (demo?.skill) guide(node, { ...demo, prompted: true })
}
export function completeAction(node: HTMLElement) {
  const demo = steps.get(node)
  if (demo?.skill) practice(demo.skill, demo.prompted ? 'help' : 'solo')
}
export function celebrate(anchor: Anchor) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const [x, y] = center(anchor)
  for (const side of [-1, 0, 1]) {
    const star = document.createElement('i')
    star.className = 'success-spark'
    star.setAttribute('aria-hidden', 'true')
    star.style.left = x + 'px'
    star.style.top = y + 'px'
    document.body.append(star)
    const rise = y < 92 ? 62 : -66
    const effect = star.animate(
      [
        { transform: 'scale(.2)', opacity: 0 },
        {
          transform:
            'translate(' + side * 25 + 'px,' + rise * 0.55 + 'px) scale(1.15)',
          opacity: 1,
          offset: 0.4,
        },
        {
          transform:
            'translate(' +
            side * 54 +
            'px,' +
            rise +
            'px) rotate(40deg) scale(.55)',
          opacity: 0,
        },
      ],
      { duration: 620, easing: 'ease-out' },
    )
    effect.onfinish = () => star.remove()
  }
}
function center(anchor: Anchor): Point {
  if (typeof anchor === 'function') return anchor()
  const r = anchor.getBoundingClientRect()
  return [r.left + r.width / 2, r.top + r.height / 2]
}
export function setupGuidance(say: (message: string) => void) {
  const layer = document.createElement('div')
  layer.id = 'play-guide'
  layer.setAttribute('aria-hidden', 'true')
  layer.innerHTML =
    '<div class="trail"></div><div class="goal"></div><div class="focus"></div>'
  const hand = document
    .querySelector('#site > .guide svg')!
    .cloneNode(true) as SVGElement
  layer.append(hand)
  const trail = layer.querySelector<HTMLElement>('.trail')!
  document.querySelector('main')!.append(layer)
  let current: HTMLElement | undefined, config: Demo | undefined
  let since = 0,
    demonstrated = false
  const pointers = new Set<number>()
  let delay = 5000
  function reset() {
    current = undefined
    config = undefined
    layer.hidden = true
    hand.getAnimations().forEach((a) => a.cancel())
    since = performance.now()
    demonstrated = false
  }
  reset()
  window.addEventListener(
    'pointerdown',
    (e) => {
      pointers.add(e.pointerId)
      reset()
    },
    true,
  )
  for (const event of ['pointerup', 'pointercancel'] as const)
    window.addEventListener(
      event,
      (e) => {
        pointers.delete(e.pointerId)
        reset()
      },
      true,
    )
  window.addEventListener('blur', () => {
    pointers.clear()
    reset()
  })
  window.addEventListener('keydown', reset)
  window.addEventListener('click', reset, true)
  window.addEventListener('resize', reset)
  document.addEventListener('visibilitychange', reset)
  // Only demonstrate actions. Never choose a card, color or replay for the child.
  const priorities = [
    '[data-demo]',
    '.ride-marker:not(.seat),.drag-handle,.nozzle.active,.cap.active,.ticket.active,.snack.active',
    '.bench .active:only-child',
    '.ride-actions:not(.moving-controls) > button:only-child:not(.drive-wheel),.service-action,.race-controls [aria-label="加速"]',
  ]
  function target() {
    if (!document.getElementById('town')!.hidden) return
    for (const selector of priorities) {
      for (const node of document.querySelectorAll<HTMLElement>(selector)) {
        if (
          node.matches(':disabled, [data-replay]') ||
          node.closest('[inert], [hidden]') ||
          !node.getClientRects().length ||
          getComputedStyle(node).visibility === 'hidden'
        )
          continue
        if (
          node.closest('#transit') &&
          node.matches('.ride-actions button') &&
          ['按喇叭', '加速', '慢一点'].includes(node.textContent || '')
        )
          continue
        return node
      }
    }
  }
  window.setInterval(() => {
    if (document.hidden || pointers.size) return
    const node = target()
    const step = node?.hasAttribute('data-demo') ? steps.get(node) : undefined
    if (node !== current || config !== step) {
      reset()
      current = node
      config = step
      delay = step?.prompted ? 2500 : step?.skill ? hintDelay(step.skill) : 5000
    }
    const age = performance.now() - since
    if (!node || age < delay) return
    if (step) step.prompted = true
    if (age >= delay + 9000) {
      layer.hidden = true
      return
    }
    const { from = node, to, gesture, voice } = step ?? {}
    // Point at the picture without covering the label on tap-only buttons.
    const icon =
      !gesture &&
      !to &&
      from === node &&
      node.classList.contains('picture-action')
        ? node.querySelector(':scope > svg')
        : null
    const [x, y] = center(icon ?? from)
    const distance = Math.min(115, Math.min(innerHeight, innerWidth) * 0.24)
    const [u, v] = to
      ? center(to)
      : [
          x + (gesture === '→' ? distance : gesture === '←' ? -distance : 0),
          y + (gesture === '↓' ? distance : gesture === '↑' ? -distance : 0),
        ]
    const dx = Math.max(18, Math.min(innerWidth - 18, u)) - x,
      dy = Math.max(18, Math.min(innerHeight - 18, v)) - y
    const length = Math.hypot(dx, dy)
    layer.hidden = false
    layer.style.left = x + 'px'
    layer.style.top = y + 'px'
    layer.classList.toggle('drag', length > 12)
    layer.style.setProperty('--gx', dx + 'px')
    layer.style.setProperty('--gy', dy + 'px')
    trail.style.width = length + 'px'
    trail.style.transform = 'rotate(' + Math.atan2(dy, dx) + 'rad)'
    hand.style.visibility = age < delay + 5000 ? 'hidden' : 'visible'
    if (age >= delay + 5000 && !demonstrated) {
      demonstrated = true
      if (!window.speechSynthesis?.speaking) {
        say(
          voice ??
            (length > 12
              ? '跟着小手拖一拖'
              : gesture === '按住'
                ? '按住这里'
                : gesture === 'rotate'
                  ? '转一转'
                  : gesture === 'wipe'
                    ? '擦一擦'
                    : '点点这里吧'),
        )
      }
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const end = length > 12 ? 'translate(var(--gx),var(--gy))' : 'scale(.77)'
      const frames: Keyframe[] = [
        { opacity: 0, transform: 'none' },
        { opacity: 1, offset: 0.16, transform: 'none' },
        { opacity: 1, offset: gesture === '按住' ? 0.3 : 0.72, transform: end },
        { opacity: 1, offset: 0.86, transform: end },
        { opacity: 0, transform: end },
      ]
      if (gesture === 'rotate' || gesture === 'wipe') {
        const offsets =
          gesture === 'rotate'
            ? [
                [0, -25],
                [26, 0],
                [0, 26],
                [-26, 0],
                [0, -25],
              ]
            : [
                [0, 0],
                [32, -16],
                [-24, 6],
                [32, 18],
                [0, 0],
              ]
        frames.splice(
          1,
          3,
          ...offsets.map(([dx, dy]) => ({
            opacity: 1,
            transform: 'translate(' + dx + 'px,' + dy + 'px)',
          })),
        )
        frames[frames.length - 1] = { opacity: 0 }
      }
      hand.animate(frames, {
        duration: gesture || length > 12 ? 1950 : 1250,
        iterations: 2,
        easing: 'ease-in-out',
        fill: 'forwards',
      })
    }
  }, 300)
}
