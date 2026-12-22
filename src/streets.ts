import type { Destination } from './town'

const tree = `<path stroke="#a56541" stroke-width="9" d="M0 0v-58"/>
  <ellipse cy="-59" rx="26" ry="41" fill="#48af76"/>
  <ellipse cx="-5" cy="-65" rx="21" ry="33" fill="#83d45c"/>
  <ellipse cx="-11" cy="-80" rx="5" ry="9" fill="#c5ed79"/>`

function cottage(x: number, color: string) {
  return `<g transform="translate(${x} 0)">
 <rect y="88" width="99" height="65" rx="6" fill="#fff1c6"/>
 <path fill="#ffd695" d="M0 87h99v14H0z"/>
 <path d="M-6 94L14 62H86L106 94Z" fill="${color}" stroke="${color}" stroke-width="7" stroke-linejoin="round"/>
 <path d="M41 153v-26a11 11 0 0 1 22 0v26" fill="#b77c50"/>
 <path d="M10 111h20v20H10zM70 111h20v20H70z" fill="#66cbe6" stroke="white" stroke-width="4"/>
 </g>`
}
const harbor = `<path fill="#51c2de" d="M0 120H900v40H0z"/>
 <path stroke="#bcf5fa" stroke-width="4" stroke-linecap="round" d="M75 138h44m52 7h73m311-8h82m82 4h101"/>
 <g transform="translate(140 0)">
 <path d="M0 128L10 43H41L53 128Z" fill="#fff9da"/>
 <path d="M8 66H44L47 86H5ZM3 105H50L53 128H0Z" fill="#f97756"/>
 <rect x="7" y="25" width="37" height="21" rx="4" fill="#ffe478" stroke="#517793" stroke-width="6"/>
 <path fill="#f97756" d="M-1 23L25 4L52 23Z"/></g>
 <path d="M651 105h65l-15 15h-34z" fill="#ed7346"/><path d="M682 101V48l-29 53zm5 0V67l22 34z" fill="#fffaf2"/>`
export function scenery(job: Destination) {
  const country = ['lost', 'sprinkle'].includes(job)
  const buildings =
    country || job === 'port'
      ? ''
      : [55, 205, 335, 584, 752]
          .map((x, i) => cottage(x, ['#f88767', '#5bb1ea', '#f9b446'][i % 3]))
          .join('')
  const trees =
    job === 'port' ? [40, 255, 845] : [32, 201, 324, 474, 542, 723, 866]
  const landscape = job === 'port' ? harbor : buildings
  return `<svg class="skyline" viewBox="0 0 900 165" preserveAspectRatio="none" aria-hidden="true">
 <path d="M0 140Q140 49 312 118T656 95Q789 39 900 115V165H0" fill="#90dba5"/>
 ${landscape}
 ${trees.map((x, i) => `<g transform="translate(${x} 152) scale(${i % 2 ? 0.65 : 0.93})">${tree}</g>`).join('')}
 <path d="M0 151Q154 136 343 150T690 150Q854 136 900 149V165H0" fill="#9ddd67"/>
 </svg>`
}

const props: Record<string, string> = {
  '🪝': `<path d="M50 29v15c0 10 23 10 23 27a23 23 0 1 1-46 0" stroke="#455779" stroke-width="16" fill="none"/>
 <path d="M50 29v15c0 10 23 10 23 27a23 23 0 1 1-46 0" stroke="#ffbd37" stroke-width="9" fill="none"/>
 <rect x="23" y="5" width="54" height="37" rx="10" fill="#ffb72b"/><path d="M31 34l12-20m6 20 12-20" stroke="#475578" stroke-width="9"/>`,
  '🚢': `<path fill="#e5553d" d="M15 55V14h13v41"/><rect x="7" y="28" width="36" height="32" rx="4" fill="#fffcdf"/>
 <path stroke="#69b6d9" stroke-width="8" d="M12 40h9m6 0h9"/>
 <path fill="#336395" d="M2 54h96L78 83H14Z"/><path fill="#fb7150" d="M9 71h77l-8 12H14Z"/>
 <path d="M21 63h48" stroke-dasharray="2 12" stroke-linecap="round" stroke="white" stroke-width="5"/>`,
  '🛑': '<path fill="#ed5243" d="M31 4h38l27 27v38L69 96H31L4 69V31Z"/><text x="50" y="69" font-size="54" font-weight="bold" text-anchor="middle" fill="white" stroke="none">停</text>',
  '⛔': '<circle cx="50" cy="50" r="45" fill="#ed5243"/><path stroke="white" stroke-width="16" d="M18 50h64"/>',
  '🚸': '<rect x="5" y="5" width="90" height="90" rx="9" fill="#328be6"/><path d="M50 12L12 82H88Z" fill="white" stroke="none"/><circle cx="52" cy="36" r="6" fill="#274160"/><path d="M49 46l-4 14-9 12m9-12 13 12M37 54l12-8 12 10" stroke-width="6" stroke="#274160" fill="none"/>',
  '⭐': '<path fill="#ffca2f" d="M50 5L64 33L96 38L73 60L78 92L50 77L22 92L27 60L4 38L36 33Z"/><path stroke="#fff2a5" stroke-width="6" d="M48 26L40 43L23 46" fill="none"/>',
  '🔥': '<path fill="#fb6940" d="M46 95Q3 91 19 38L31 50Q48 25 40 5Q65 12 68 50L80 34Q103 88 55 95Z"/><path fill="#ffde53" stroke="none" d="M50 91Q22 83 52 48Q81 84 50 91"/>',
}
export function prop(key: string) {
  const shape = props[key]
  if (shape)
    return `<svg class="job-art" aria-hidden="true" viewBox="0 0 100 100" stroke="#fff9df" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>`
}
