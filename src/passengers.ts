// Small inline drawings keep the passenger faces consistent on offline devices.
const faces: Record<string, [string, string]> = {
  '🐱': [
    '#ffbe53',
    '<path d="M13 47L14 12L43 31M87 47L86 12L57 31" fill="#ffb142"/><path d="M20 36L20 24L31 34M80 36L80 24L69 34" fill="#ff8376" stroke="none"/>',
  ],
  '🐰': [
    '#fff5ed',
    '<g fill="#fff5ed"><ellipse cx="31" cy="29" rx="12" ry="27" transform="rotate(-14 31 29)"/><ellipse cx="69" cy="29" rx="12" ry="27" transform="rotate(14 69 29)"/></g><path d="M27 14L32 34M73 14L68 34" stroke="#ff9fae" stroke-width="8"/>',
  ],
  '🐶': [
    '#ffe7b8',
    '<path d="M43 33Q1 -6 4 63Q13 83 28 53M57 33Q99 -6 96 63Q87 83 72 53" fill="#b56b45"/>',
  ],
  '🐻': [
    '#e9a063',
    '<g fill="#c47c47"><circle cx="24" cy="32" r="16"/><circle cx="76" cy="32" r="16"/></g>',
  ],
  '🐼': [
    '#fffdf1',
    '<g fill="#2d4057"><circle cx="24" cy="32" r="16"/><circle cx="76" cy="32" r="16"/></g>',
  ],
  '👦🏻': ['#ffce9c', ''],
  '👧🏻': [
    '#ffce9c',
    '<g fill="#734537"><circle cx="13" cy="57" r="11"/><circle cx="87" cy="57" r="11"/></g>',
  ],
}
export function passenger(art: string) {
  const face = faces[art]
  if (!face) return art
  const child = art === '👦🏻' || art === '👧🏻'
  return `<svg class="passenger" aria-hidden="true" viewBox="0 0 100 100"><g stroke="#513c39" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
 ${face[1]}
 <rect x="12" y="29" width="76" height="62" rx="30" fill="${face[0]}"/>
 ${child ? '<path fill="#714439" d="M10 52Q3 12 49 16Q92 12 90 52L65 36Q48 45 38 35Z"/>' : '<ellipse cx="50" cy="73" rx="18" ry="13" stroke="none" fill="#fff1d6"/><path d="M45 67H55L50 71Z"/>'}
 ${art === '🐼' ? '<g fill="#445771"><circle cx="32" cy="56" r="11"/><circle cx="68" cy="56" r="11"/></g>' : ''}
 <path d="M44 74Q50 82 56 74" fill="none"/></g>
 <g fill="#22374f"><ellipse cx="32" cy="57" rx="5" ry="7"/><ellipse cx="68" cy="57" rx="5" ry="7"/></g>
 <g fill="white"><circle cx="33" cy="54" r="2"/><circle cx="69" cy="54" r="2"/></g>
 <path stroke="#fa827d" stroke-width="6" stroke-linecap="round" d="M22 68H29M71 68H78"/></svg>`
}
