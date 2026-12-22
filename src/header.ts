import { icon } from './icons'
import './header.css'

const title = document.querySelector<HTMLElement>('#scene-title')!
const back = document.querySelector<HTMLButtonElement>('#home')!
back.innerHTML = icon('back')

export function setHeader(name: string, returnTo: string, goBack: () => void) {
  title.textContent = name
  back.hidden = false
  back.setAttribute('aria-label', returnTo)
  back.onclick = goBack
}
export function townHeader() {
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
