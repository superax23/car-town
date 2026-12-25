import { version } from '../package.json'
import { closeDialog, showDialog } from './dialog'
import { icon } from './icons'
import './header.css'

const title = document.querySelector<HTMLElement>('#scene-title')!
const back = document.querySelector<HTMLButtonElement>('#home')!
const settings = document.querySelector<HTMLButtonElement>('#settings')!
const menu = document.querySelector<HTMLDialogElement>('#settings-menu')!
back.innerHTML = icon('back')
settings.innerHTML = icon('settings')

export function setupSettings(prepareFamily: () => HTMLDialogElement) {
  const about = document.querySelector<HTMLDialogElement>('#about')!
  const done = about.querySelector<HTMLButtonElement>('.panel-done')!
  const full = document.querySelector<HTMLButtonElement>('#full')!
  const notice = document.querySelector<HTMLElement>('#fullscreen-notice')!

  settings.onclick = () => {
    updateFullscreen()
    showDialog(menu)
    settings.setAttribute('aria-expanded', 'true')
  }
  menu.addEventListener('close', () => {
    settings.setAttribute('aria-expanded', String(menu.hasAttribute('open')))
  })
  for (const dialog of [menu, about]) {
    dialog.onclick = (event) => {
      if (event.target === dialog) closeDialog()
    }
  }

  function updateFullscreen() {
    const active = !!document.fullscreenElement
    full.innerHTML = icon(active ? 'small' : 'full') + '全屏'
    full.setAttribute('aria-checked', String(active))
    full.disabled = !active && !document.fullscreenEnabled
    notice.textContent = full.disabled ? '当前浏览器暂不支持全屏' : ''
    notice.hidden = !full.disabled
  }
  updateFullscreen()
  document.addEventListener('fullscreenchange', () => {
    updateFullscreen()
    // Entering fullscreen puts the page above an already open modal.
    if (document.fullscreenElement && menu.hasAttribute('open')) {
      showDialog(menu)
      full.focus()
    }
  })
  let changingFullscreen = false
  full.onclick = async () => {
    if (changingFullscreen) return
    changingFullscreen = true
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notice.textContent = '当前浏览器无法切换全屏'
      notice.hidden = false
    } finally {
      changingFullscreen = false
    }
  }

  function openPanel(dialog: HTMLDialogElement) {
    if (!menu.hasAttribute('open')) return
    const heading = dialog.querySelector<HTMLElement>(
      '.family-heading, .about-card',
    )!
    heading.prepend(done)
    done.setAttribute(
      'aria-label',
      dialog === about ? '关闭关于' : '关闭家长中心',
    )
    done.onclick = closeDialog
    showDialog(dialog)
  }
  document.querySelector<HTMLButtonElement>('#family-entry')!.onclick = () => {
    openPanel(prepareFamily())
  }
  about.querySelector('.about-car')!.innerHTML = icon('logo')
  about.querySelector('#version')!.textContent = '版本 ' + version
  document.querySelector<HTMLButtonElement>('#about-entry')!.onclick = () => {
    openPanel(about)
  }
}

export function setHeader(name: string, returnTo: string, goBack: () => void) {
  closeDialog()
  settings.hidden = true
  title.textContent = name
  back.hidden = false
  back.setAttribute('aria-label', returnTo)
  back.onclick = goBack
}
export function townHeader() {
  settings.hidden = false
  title.textContent = '汽车小镇'
  back.hidden = true
  back.onclick = null
}

export function rememberHeader() {
  const name = title.textContent!
  const label = back.getAttribute('aria-label')!
  const handler = back.onclick
  return () => {
    title.textContent = name
    settings.hidden = true
    back.hidden = false
    back.setAttribute('aria-label', label)
    back.onclick = handler
  }
}
