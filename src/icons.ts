const drawings: Record<string, string> = {
  action:
    '<path fill="#fff7c9" d="M7 35L26 16l6 6-19 19q-6 4-8-2z"/><path fill="#ffd43b" d="m31 3 4 8 9 1-6 7 1 9-8-4-8 4 1-9-6-7 9-1Z"/><path stroke="#fff" d="M9 10v9m-4-5h9M36 34v9m-4-5h9"/>',
  helmet:
    '<path fill="#ff9829" d="M5 32Q4 9 24 9T43 32"/><rect x="18" y="5" width="12" height="26" rx="4" fill="#ffe04a"/><rect x="2" y="29" width="44" height="10" rx="5" fill="#fff093"/><path d="M11 25v-5m26 5v-5"/>',
  paint: `<path fill="#fff4ce" d="M25 5C13 4 4 13 4 24s9 19 19 19c7 0 7-5 5-8-2-5 1-7 6-7 9 0 12-5 8-12C39 9 32 6 25 5Z"/>
    <g stroke="none"><circle fill="#fb5854" cx="15" cy="16" r="4.5"/><circle fill="#ffc21e" cx="27" cy="13" r="4.5"/><circle fill="#37be83" cx="36" cy="20" r="4"/><circle fill="#3ba3ff" cx="12" cy="28" r="4.5"/></g><circle cx="21" cy="34" r="2.5" fill="#b276f1"/>`,
  light: `<path fill="#fff187" d="M16 33C16 27 9 26 9 16a15 15 0 1 1 30 0c0 10-7 11-7 17Z" transform="translate(3 3) scale(.88)"/>
    <path d="M18 32h12v7q-6 9-12 0Z" fill="#d5eafb"/><path d="M18 37h12M24 31v-9l-5-5m5 5 5-5M3 12l-2-2M4 25l-3 1M45 12l2-2M44 25l3 1"/>`,
  horn: `<g transform="rotate(-19 24 24)"><path fill="#f24c4c" d="M21 31Q32 46 13 40L8 28l8-4Z"/><circle cx="11" cy="24" r="9" fill="#ff5e57"/><path fill="#ffe069" d="M16 19Q27 19 35 9v30Q27 29 16 29Z"/><rect x="33" y="8" width="5" height="31" rx="2" fill="#fff6e4"/><path d="M43 17l3-2m-3 9h4m-4 7 3 2"/></g>`,
  wash: `<g transform="rotate(-15 24 26)"><rect x="4" y="16" width="38" height="25" rx="7" fill="#ffb22b"/><rect x="4" y="14" width="38" height="19" rx="6" fill="#ffe35f"/><path fill="#fff" d="M8 20A6 6 0 0 1 13 9a8 8 0 0 1 15 1 6 6 0 1 1 4 10v5a3 3 0 0 1-6 0v-6Q16 23 8 20Z"/><path d="M11 26h1m6 2h1m16-5h1"/></g><circle fill="white" cx="40" cy="6" r="4"/>`,
  drive: `<circle cx="24" cy="24" r="20" fill="#24415c"/><circle cx="24" cy="24" r="14" fill="#8bdcf9"/><path fill="white" d="M9 19q15 4 30 0v6Q28 25 28 39h-8Q20 25 9 25Z"/><circle cx="24" cy="25" r="6" fill="#ffb326"/>`,
  settings: `<g stroke="currentColor" stroke-width="8">
    <circle cx="24" cy="24" r="12"/>
    <path d="M24 5v4m0 30v4M5 24h4m30 0h4M10.6 10.6l2.8 2.8m21.2 21.2 2.8 2.8m0-26.8-2.8 2.8M13.4 34.6l-2.8 2.8"/>
  </g>`,
  sound:
    '<path d="M6 18h8L26 8v32L14 30H6Z" fill="currentColor"/><path d="M32 16q7 8 0 16M38 10q12 14 0 28"/>',
  mute: '<path d="M6 18h8L26 8v32L14 30H6Z" fill="currentColor"/><path d="m33 18 11 12m0-12L33 30"/>',
  full: '<path d="M7 18V8h11m12 0h11v10m0 12v10H30m-12 0H7V30"/>',
  small: '<path d="M18 7v11H7m34 0H30V7M7 30h11v11m12 0V30h11"/>',
  back: '<path d="M24 7 6 23l18 17V29q11-2 18 9 1-21-18-21Z" fill="white"/>',
  left: '<path d="M25 5 5 24l20 19V32h17V16H25Z" fill="white"/>',
  right: '<path d="M23 5 43 24 23 43V32H6V16h17Z" fill="white"/>',
  water:
    '<path fill="#a6e9ff" d="M24 3Q8 20 8 28a16 16 0 0 0 32 0Q40 20 24 3Z"/><path stroke="white" d="M14 27q0 7 6 9"/>',
  match:
    '<path fill="#ff8365" d="M3 19 24 3l21 16v24H3Z"/><path fill="#fff7d1" d="M9 23h30v20H9Z"/><path d="M13 29h22M13 35h22"/><circle cx="24" cy="15" r="4" fill="#ffdc48"/>',
  listen:
    '<path d="M6 31V22a18 18 0 0 1 36 0v9" stroke-width="6"/><path d="M6 31V22a18 18 0 0 1 36 0v9" stroke-width="3" stroke="#c18bff"/><rect x="2" y="23" width="12" height="19" rx="5" fill="#ffc638"/><rect x="34" y="23" width="12" height="19" rx="5" fill="#ffc638"/><path d="M23 32V16l7 3"/><circle cx="20" cy="32" r="4" fill="#299be8"/>',
  logo: `<path fill="#ffbe1d" d="M4 24q0-5 8-6l4-8q2-5 9-5h5q5 0 7 6l3 8q5 1 5 7v8H3Z"/><path d="m15 19 4-9h12l4 9Z" fill="#9eeaff"/><circle fill="#233d5b" cx="12" cy="35" r="6"/><circle fill="#233d5b" cx="36" cy="35" r="6"/><path d="M11 25h2m22 0h2M20 26q4 5 8 0"/>`,
}
export function icon(name: string) {
  const control = ['sound', 'mute', 'small', 'full'].includes(name)
  return `<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="${control ? 'currentColor' : '#243e59'}" stroke-width="${control ? 4 : 2.5}" stroke-linejoin="round" stroke-linecap="round">${drawings[name]}</svg>`
}
