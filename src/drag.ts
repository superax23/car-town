// A tap is enough. Dragging to the target is an optional second gesture.
export function enableDragging(
  option: HTMLButtonElement,
  slot: HTMLElement,
  drop: (event: PointerEvent) => void,
) {
  let origin: PointerEvent | undefined
  let moved = false
  option.onpointerdown = (e) => {
    if (!e.isPrimary) return
    origin = e
    moved = false
    option.setPointerCapture(e.pointerId)
  }
  option.onpointermove = (e) => {
    if (origin?.pointerId !== e.pointerId) return
    const dx = e.clientX - origin.clientX,
      dy = e.clientY - origin.clientY
    if (Math.hypot(dx, dy) > 8) moved = true
    if (moved) {
      option.style.zIndex = '2'
      option.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'
    }
  }
  function reset() {
    option.style.transform = ''
    option.style.zIndex = ''
    origin = undefined
  }
  option.onpointercancel = reset
  option.onpointerup = (e) => {
    if (origin?.pointerId !== e.pointerId) return
    reset()
    const bounds = slot.getBoundingClientRect()
    if (
      moved &&
      e.clientX > bounds.left - 32 &&
      e.clientX < bounds.right + 32 &&
      e.clientY > bounds.top - 32 &&
      e.clientY < bounds.bottom + 32
    )
      drop(e)
  }
  option.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail > 0) e.stopImmediatePropagation()
      moved = false
    },
    true,
  )
}
