import { icon } from './icons'
import './header.css'

const title = document.querySelector<HTMLElement>('#scene-title')!
const heading = title.parentElement!
const back = document.querySelector<HTMLButtonElement>('#home')!
back.innerHTML = icon('back')

export function setHeader(name: string, returnTo: string, goBack: () => void) {
  heading.removeAttribute('tabindex')
  heading.removeAttribute('aria-description')
  title.textContent = name
  back.hidden = false
  back.setAttribute('aria-label', returnTo)
  back.onclick = goBack
}
export function townHeader() {
  heading.tabIndex = 0
  heading.setAttribute(
    'aria-description',
    '长按标题或按住回车键 1.5 秒进入家长中心',
  )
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
    back.hidden = false
    back.setAttribute('aria-label', label)
    back.onclick = handler
  }
}
