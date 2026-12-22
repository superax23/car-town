import { guide, celebrate } from './guidance'

// The worksite camera puts ground level at 65.5% of the viewport.
export function placement(parent: HTMLElement) {
  const slot = document.createElement('div')
  slot.className = 'build-slot'
  slot.hidden = true
  slot.setAttribute('aria-hidden', 'true')
  parent.append(slot)
  function show(
    action: HTMLElement,
    x: number,
    y: number,
    width: number,
    height: number,
    shift: number,
    lift: number,
    sceneWidth: number,
    sceneHeight: number,
    skill: string,
  ) {
    slot.hidden = false
    slot.style.setProperty(
      '--unit',
      `min(${100 / sceneWidth}vw, ${100 / sceneHeight}vh)`,
    )
    slot.style.left = `calc(50% + ${x} * var(--unit))`
    slot.style.top = `calc(65.5% - ${y} * var(--unit))`
    slot.style.width = `calc(${width} * var(--unit))`
    slot.style.height = `calc(${height} * var(--unit))`
    guide(action, {
      skill,
      from: () => {
        const rect = slot.getBoundingClientRect()
        const scale = Math.min(
          innerWidth / sceneWidth,
          innerHeight / sceneHeight,
        )
        return [
          rect.left + rect.width / 2 + shift * scale,
          rect.top + rect.height / 2 - lift * scale,
        ]
      },
      to: slot,
      voice: '拖到虚线框里吧',
    })
  }
  function hide(placed = false) {
    if (placed && !slot.hidden) celebrate(slot)
    slot.hidden = true
  }
  return { slot, show, hide }
}
