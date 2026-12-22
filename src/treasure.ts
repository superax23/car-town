function art(body: string) {
  return '<svg viewBox="0 0 100 90" aria-hidden="true">' + body + '</svg>'
}

export const rock =
  art(`<ellipse cx="50" cy="76" rx="49" ry="10" fill="#af6e3c" opacity=".45"/>
<path fill="#b7633d" d="M4 68 13 41 32 35 43 16 69 18 88 43 96 71 69 80 18 78Z"/>
<path fill="#ed9959" d="M4 68 13 41 32 35 43 16 69 18 79 53 56 73 18 78Z"/>
<path fill="#ffca7e" d="M13 41 32 35 43 16 69 18 57 32 37 39 24 52Z"/>
<path fill="#d57a4a" d="M24 52 37 39 56 46 60 61 43 69Z"/>
<path fill="#ffdc92" d="m59 59 7-14 19 3 7 16-13 7Z"/>
<path fill="#fff" d="m73 0 4 13 13 4-13 4-4 13-4-13-13-4 13-4Z"/>`)

function gem(base: string, shade: string, shine: string) {
  return art(`<path fill="${base}" d="M6 32 24 10H76L94 32 50 82Z"/>
  <path fill="${shade}" d="M6 32H32L50 82ZM68 32H94L50 82Z"/>
  <path fill="${shine}" d="M6 32 24 10 32 32 50 10 68 32 76 10 94 32Z"/>
  <path fill="#fff" d="m30 9 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z"/>`)
}
const bone = art(
  `<path fill="#fff4c7" stroke="#b57a42" stroke-width="5" d="M17 52C-3 39 22 15 35 35L60 22C58 1 91 5 84 25 105 38 79 61 68 43L42 56C47 78 14 83 18 65Q7 61 17 52Z"/>`,
)
const footprint = art(
  `<ellipse cx="50" cy="45" rx="43" ry="39" fill="#dd9658"/><ellipse cx="50" cy="42" rx="39" ry="35" fill="#ffce89"/><path fill="#a2553c" d="M38 64C37 50 12 43 20 29Q25 24 39 39Q40 9 50 12Q60 11 61 39Q77 21 81 32C85 44 62 47 62 64Q49 74 38 64Z"/>`,
)
function chest(color: string) {
  return art(`<rect x="9" y="15" width="82" height="62" rx="13" fill="${color}" stroke="#934e39" stroke-width="5"/>
 <path stroke="#ffda4b" stroke-width="9" d="M24 15V77M76 15V77M6 41H94"/>
 <rect x="38" y="32" width="24" height="25" rx="6" fill="#fff099" stroke="#ed9b18" stroke-width="4"/>
 <circle cx="50" cy="43" r="4" fill="#714244"/><path stroke="#714244" stroke-width="5" d="M50 43V51"/>`)
}
export const treasures = [
  { name: '红宝石', image: gem('#ff476e', '#c02758', '#ffacba'), kind: 0 },
  { name: '蓝宝石', image: gem('#24c8ff', '#2771da', '#a7f6ff'), kind: 0 },
  { name: '恐龙骨头化石', image: bone, kind: 1 },
  { name: '恐龙脚印化石', image: footprint, kind: 1 },
  { name: '绿色宝箱', image: chest('#28c68d'), kind: 2 },
  { name: '紫色宝箱', image: chest('#9160ee'), kind: 2 },
]
