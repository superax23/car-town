// Older WebKit treats <dialog> as an ordinary inline element. Keep the
// same [open] state for CSS, keyboard handling and both ways of opening it.
const backdrop = document.createElement('div')
backdrop.className = 'dialog-shade'
const main = document.querySelector('main')!
const settings = document.querySelector<HTMLButtonElement>('#settings')!

export function closeDialog() {
  const panel = document.querySelector<HTMLDialogElement>('dialog[open]')
  if (!panel) return
  if (!backdrop.isConnected) {
    panel.close()
    return
  }
  panel.removeAttribute('open')
  backdrop.remove()
  main.removeAttribute('aria-hidden')
  document.removeEventListener('keydown', handleKeys, true)
  panel.dispatchEvent(new Event('close'))
  settings.focus()
}

function handleKeys(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeDialog()
  }
  if (event.key !== 'Tab') return
  const buttons = Array.from(
    document.querySelectorAll<HTMLElement>(
      'dialog[open] button:not(:disabled), dialog[open] input:not(:disabled)',
    ),
  ).filter((node) => node.getClientRects().length)
  const first = buttons[0]
  const last = buttons[buttons.length - 1]
  if (document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault()
    const next = event.shiftKey ? last : first
    next.focus()
  }
}

export function showDialog(panel: HTMLDialogElement) {
  closeDialog()
  if (
    typeof panel.showModal === 'function' &&
    typeof panel.close === 'function'
  ) {
    panel.showModal()
    return
  }
  panel.classList.add('dialog-fallback')
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('open', '')
  backdrop.onclick = closeDialog
  document.body.append(backdrop)
  document.addEventListener('keydown', handleKeys, true)
  panel.querySelector<HTMLElement>('button:not(:disabled)')?.focus()
  main.setAttribute('aria-hidden', 'true')
}
