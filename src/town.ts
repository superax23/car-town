import { cityTasks, rescueTasks, tripResult } from './cityResults'
import {
  completedBridge,
  completedHouse,
  roadOpen,
  type House,
} from './progress'
import { setHeader, townHeader } from './header'
import { icon } from './icons'
import './town.css'

const districts = [
  ['cars', '我的车库', 'logo', '#ff614d'],
  ['service', '汽车服务区', 'wash', '#10bca6'],
  ['works', '建筑工地', 'helmet', '#ef9c25'],
  ['city', '城市生活', 'logo', '#359bea'],
  ['rescue', '救援中心', 'logo', '#ff565b'],
  ['trips', '驾驶乐园', 'drive', '#6a88d8'],
] as const
const stops = [
  ['factory', '装配厂', 'action', '#f0ac33'],
  ['play', '泡泡车库', 'logo', '#ff5947'],

  ['paint', '喷漆屋', 'paint', '#b260db'],
  ['road', '快乐修路', 'helmet', '#f69c24'],
  ['house', '盖房子', 'action', '#e95647'],
  ['bridge', '快乐建桥', 'drive', '#4e83e5'],
  ['mine', '矿山寻宝', 'action', '#a060d0'],
  ['free', '工程车自由玩', 'helmet', '#ec8a23'],
  ['port', '快乐大港口', 'helmet', '#28b7c7'],
  ['bus', '快乐公交', 'logo', '#36b29a'],
  ['taxi', '出租车', 'logo', '#ffbb34'],
  ['parcel', '快递配送', 'logo', '#5899fb'],
  ['school', '快乐上学', 'logo', '#ffa129'],
  ['garbage', '垃圾清运', 'logo', '#49b569'],
  ['sprinkle', '洒水清洁', 'logo', '#2cbddd'],
  ['fire', '消防救援', 'logo', '#fc5e49'],
  ['medic', '动物救护', 'logo', '#f58092'],
  ['police', '小小交通警察', 'logo', '#468bea'],
  ['tow', '拖车救援', 'logo', '#ffba38'],
  ['lost', '寻找小动物', 'logo', '#9164cc'],
  ['drive', '公路旅行', 'drive', '#20b4a9'],
  ['race', '赛车乐园', 'drive', '#ff536e'],
  ['kart', '3D 卡丁车', 'drive', '#7b5ce6'],
  ['match', '汽车回家', 'match', '#e36280'],
  ['listen', '听一听', 'listen', '#5577dd'],
] as const
export type Destination = (typeof stops)[number][0] | 'service'
type District = (typeof districts)[number][0]
type Place = Destination | District
const areas: Record<Exclude<District, 'service'>, Destination[]> = {
  cars: ['play', 'paint', 'factory', 'match', 'listen'],
  works: ['road', 'house', 'bridge', 'mine', 'port'],
  city: [...cityTasks],
  rescue: [...rescueTasks],
  trips: ['drive', 'race', 'kart'],
}
const vehicles: Partial<Record<Place, number>> = {
  cars: 0,
  city: 6,
  rescue: 1,
  works: 13,
  play: 0,
  port: 7,
  bus: 6,
  taxi: 5,
  parcel: 19,
  school: 14,
  garbage: 16,
  sprinkle: 15,
  fire: 1,
  medic: 2,
  police: 8,
  tow: 18,
  lost: 20,
  race: 17,
}

const gem =
  '<path d="M37 39 49 23H81L93 39 65 70Z" fill="#8a55ec"/><path fill="#d6baff" d="M37 39 49 23 55 39 65 23 75 39 81 23 93 39Z"/><path fill="#bc8bff" d="M55 39H75L65 70Z"/>'
const car =
  '<g stroke="#274461" stroke-width="3"><path fill="#ff6951" d="M35 56 44 37Q47 31 54 31H76Q83 31 86 37L95 56Z"/><path fill="#9beaff" d="M45 53 52 38H78L85 53Z"/><rect x="30" y="49" width="70" height="24" rx="10" fill="#ff6641"/><path d="M39 71v6h9v-6m34 0v6h9v-6" stroke-width="6"/><path d="M57 61q8 9 16 0" fill="none"/></g><g fill="#fff8b4"><circle cx="42" cy="59" r="5"/><circle cx="88" cy="59" r="5"/></g>'
export function homeArt(home: House) {
  const [wall, roof, door] = home.colors
  const top = [
    'M7 38L65 3L123 38Z',
    'M14 38V7H29V19H43V7H57V19H73V7H87V19H101V7H116V38Z',
    'M8 38L20 11H110L122 38Z',
  ][home.type]
  return `<g class="built-house">
    ${home.lit ? '<circle cx="65" cy="43" r="43" fill="#405588"/><circle cx="96" cy="12" r="10" fill="#fff6b0"/>' : ''}
    <rect x="21" y="31" width="88" height="44" rx="4" fill="${wall}"/>
    <path fill="${roof}" d="${top}"/>
    ${home.type === 2 ? '<path fill="#fff9e6" d="M30 11H46L42 38H20ZM64 11H78L80 38H62ZM94 11H104L116 38H98Z"/>' : ''}
    <rect x="55" y="46" width="20" height="29" rx="4" fill="${door}"/>
    <path stroke="#fff" stroke-width="4" fill="${home.lit ? '#ffda46' : '#60ccf8'}" d="M30 44h16v16H30zM84 44h16v16H84z"/>
    <path d="M22 73H49M81 73H107" stroke="#25a35c" stroke-width="9" stroke-linecap="round"/>
    <path d="M28 69h2m10 0h2m46 0h2m10 0h2" stroke="#ff7290" stroke-width="7" stroke-linecap="round"/>
  </g>`
}

function bridgeArt(style: number) {
  const rail = [
    '<path stroke="#ff6647" stroke-width="8" d="M30 71V17H100V71M65 17V42" fill="none"/>',
    '<path stroke="#945530" stroke-width="7" d="M8 24H122M15 19V69M48 19V69M82 19V69M115 19V69"/>',
    '<path fill="#818ba9" d="M6 37H124V72H102C102 40 73 40 73 72H57C57 40 28 40 28 72H6Z"/>',
  ][style]
  return `<g class="built-bridge"><ellipse fill="#52ccf5" cx="66" cy="65" rx="59" ry="17"/>
    ${rail}<path stroke="#fff" stroke-width="14" d="M4 43H126"/>
    <path stroke="#426087" stroke-width="9" d="M4 43H126"/>
    <path stroke="#fff" stroke-width="2" stroke-dasharray="8" d="M4 43H126"/>
    <path fill="#ff5243" d="M51 65H79L73 73H57Z"/><rect x="59" y="56" width="12" height="9" fill="white"/></g>`
}

function openRoad(compact = false) {
  return `<g class="built-road">
  <path stroke="#fff" stroke-width="17" d="M6 69H124"/>
  <path stroke="#455c78" stroke-width="12" d="M6 69H124"/>
  <path stroke="white" stroke-dasharray="8" stroke-width="2" d="M6 69H124"/>
  <g transform="${compact ? 'translate(26 21) scale(.68)' : ''}">
  <path stroke="#374b67" stroke-width="4" d="M90 62V48M115 62V48"/>
  <rect x="80" y="30" width="45" height="22" rx="4" stroke="white" stroke-width="2" fill="#159985"/>
  <path fill="#ffdb36" d="M87 34l2 5h5l-4 3 2 5-5-3-4 3 1-5-4-3h5z" id="road-star"/>
  <use href="#road-star" x="15"/><use href="#road-star" x="30"/>
</g></g>`
}

function construction() {
  const house = completedHouse()
  const bridge = completedBridge()
  const road = roadOpen()
  return {
    house,
    bridge,
    road,
    built: Boolean(house || road || bridge !== undefined),
  }
}

function landmark(
  id: Place,
  color: string,
  projects: ReturnType<typeof construction>,
) {
  const shop = `<rect x="18" y="22" width="94" height="54" rx="8" fill="#fff3cb"/>
 <rect x="29" y="32" width="72" height="44" rx="5" fill="#71cfeb"/>
 <path d="M8 31 21 9H109L122 31Z" fill="${color}"/>
 <path d="M36 9H49L44 31H26ZM81 9H94L104 31H86Z" fill="#fff" opacity=".8"/>
 <path d="M9 31H121" stroke="${color}" stroke-width="8" stroke-linecap="round"/>`
  let tree =
    '<rect x="8" y="52" width="6" height="20" rx="3" fill="#a06239"/><ellipse cx="11" cy="45" rx="11" ry="18" fill="#239864"/><ellipse cx="9" cy="39" rx="8" ry="12" fill="#77dc50"/>'
  let scene = shop
  if (id === 'works')
    scene = `
    <path d="M10 72L37 39 66 59 92 34 122 72Z" fill="#e1a353"/>
    <path d="M21 72V11H35V72M7 14H117" stroke="#e98425" stroke-width="7" fill="none"/>
    <path d="M23 18L34 29 23 40 34 51 23 62M8 12H116" fill="none" stroke="#ffcf42" stroke-width="4"/>
    <path stroke="#40566e" stroke-width="2" d="M99 16v24"/>
    <rect x="90" y="34" width="18" height="12" rx="4" fill="#ffb61d"/>
    <path d="M99 46v4a5 5 0 1 1-5 5" stroke="#41526c" stroke-width="3" fill="none"/>
    <path d="M11 72H122" stroke="#be8146" stroke-width="6" stroke-linecap="round"/>`
  if (id === 'rescue')
    scene = `
    <rect x="18" y="15" width="94" height="60" rx="6" fill="#ed5843"/>
    <path d="M28 73V31H97V73" fill="#38678b" stroke="#ffd692" stroke-width="5"/>
    <rect x="12" y="11" width="106" height="10" rx="4" fill="#fff6d6"/>
    <rect x="89" y="7" width="30" height="67" rx="4" fill="#ff7752"/>
    <path d="M87 9h34M96 42h16m-16 12h16" stroke="#fff9dc" stroke-width="6"/>
    <circle cx="104" cy="23" r="10" fill="#ffe069"/><path d="M104 16v7l5 3" stroke="#395776" stroke-width="3" fill="none"/>`
  if (id === 'city')
    scene = `
    <path fill="#63b7e6" d="M15 73V25H44V8H74V73Z"/>
    <path fill="#ffd084" d="M75 73V19H107V73Z"/>
    <path d="M25 34h9m17-17h16m15 10h16" stroke="#fff6d6" stroke-width="6"/>
    <path d="M25 74V37H102V74" stroke="#227e89" stroke-width="5" fill="#9ae1d7"/>
    <rect x="17" y="31" width="95" height="10" rx="5" fill="#2bad99"/>
    <path stroke="#207878" stroke-width="4" d="M114 72V36"/>
    <circle cx="114" cy="37" r="11" fill="#238bc1" stroke="white" stroke-width="3"/>
    <rect x="108" y="33" width="12" height="8" rx="2" fill="white"/>`
  if (id === 'city' && tripResult('sprinkle'))
    tree += `<path d="M4 73H30" stroke="#219761" stroke-width="10" stroke-linecap="round"/>
      <g stroke="#fff4ce" stroke-width="2"><circle cx="6" cy="65" r="5" fill="#ff6386"/>
      <circle cx="16" cy="61" r="6" fill="#ffb41a"/><circle cx="26" cy="65" r="5" fill="#ff6386"/></g>`
  if (id === 'city' && tripResult('garbage'))
    scene += `<rect x="102" y="57" width="11" height="18" rx="2" fill="#26b77f"/>
      <rect x="115" y="57" width="11" height="18" rx="2" fill="#278bde"/>
      <path d="M101 56h13m0 0h13" stroke="#264667" stroke-width="4"/>`
  if (id === 'rescue' && tripResult('medic'))
    scene += `<rect x="24" y="2" width="26" height="26" rx="6" fill="white"/>
      <path d="M37 6v18M28 15h18" stroke="#e83e51" stroke-width="6"/>`
  if (id === 'rescue' && tripResult('police'))
    scene += `<rect x="104" y="41" width="17" height="36" rx="6" fill="#213950"/>
      <circle cx="112.5" cy="50" r="5" fill="#ff6659"/><circle cx="112.5" cy="59" r="4" fill="#ffcc44"/>
      <circle cx="112.5" cy="68" r="5" fill="#58dc90"/>`
  if (id === 'house')
    scene =
      '<rect x="25" y="31" width="80" height="44" rx="4" fill="#ffdd82"/><path fill="#ee5246" d="M8 38 65 3 122 38Z"/><rect x="55" y="46" width="20" height="29" rx="4" fill="#9671e9"/><path stroke="#fff" stroke-width="4" fill="#60ccf8" d="M32 44h16v16H32zM82 44h16v16H82z"/>'
  if (id === 'mine')
    scene =
      '<path d="M7 74 29 18 65 6 91 22 119 73Z" fill="#bd7048"/><path d="M29 18 65 6 91 22 55 36 15 55Z" fill="#f2a669"/><path d="M37 76V37H93V76" fill="#562f44" stroke="#ffce63" stroke-width="8"/>' +
      gem
  if (id === 'bridge')
    scene =
      '<ellipse fill="#52ccf5" cx="66" cy="65" rx="59" ry="17"/><path stroke="#fb6548" stroke-width="7" d="M28 70V13M102 70V13M6 47Q22 36 28 16Q65 62 102 16Q113 38 124 47" fill="none"/><path stroke="#fff" stroke-width="12" d="M4 51H126"/><path stroke="#426087" stroke-width="7" d="M4 51H126"/><path stroke="#fff" stroke-width="2" stroke-dasharray="8" d="M4 51H126"/>'
  if (id === 'road' || id === 'drive' || id === 'trips')
    scene =
      '<path fill="#ffe093" d="M2 74 39 16H91L128 74Z"/><path fill="#53617b" d="M12 74 43 16H87L118 74Z"/><path stroke="white" stroke-width="4" stroke-dasharray="10" d="M65 19V76"/>'
  if (id === 'free')
    scene =
      '<path fill="#ffc036" d="M9 73 30 39 55 57 77 27 109 72Z"/><path stroke="#ee893a" stroke-width="9" d="M28 70V7M8 17H111"/><path stroke="#394a5b" stroke-width="3" d="M91 20V54" />'
  if (id === 'service')
    scene +=
      '<g fill="#a9f3ff" stroke="white" stroke-width="2"><circle cx="112" cy="45" r="9"/><circle cx="120" cy="27" r="6"/><circle cx="100" cy="12" r="9"/></g>'
  if (id === 'service')
    scene +=
      '<rect x="5" y="23" width="32" height="33" rx="6" fill="#2465cb" stroke="white" stroke-width="3"/><path stroke="white" stroke-width="5" fill="none" d="M17 49V31H23A6 6 0 0 1 23 43H17"/>'
  if (id === 'paint')
    scene +=
      '<g stroke-width="7" stroke-linecap="round"><path stroke="#ff6166" d="M30 32V56"/><path stroke="#ffca3b" d="M38 32V43"/><path stroke="#75cf59" d="M94 32V51"/><path stroke="#a678f4" d="M102 32V67"/></g>'
  if (id === 'drive' || id === 'trips')
    scene +=
      '<circle cx="101" cy="18" r="15" fill="#ffcd2d"/><path d="M86 67Q98 40 128 45V71Z" fill="#54ccf4"/><path d="M93 55q9-8 17-2t18-1" fill="none" stroke="white" stroke-width="3"/>'
  if (id === 'road')
    scene +=
      '<path fill="#ff6d2b" d="M84 71 98 35H104L119 71Z"/><path stroke="white" stroke-width="6" d="M93 53H109M89 63H113"/><path stroke="#784437" stroke-width="5" d="M80 72H123"/>'
  const { house, bridge, road, built } = projects
  if (id === 'house' && house) scene = homeArt(house)
  if (id === 'bridge' && bridge !== undefined) scene = bridgeArt(bridge)
  if (id === 'road' && road) scene = openRoad()
  if (id === 'works' && built) {
    scene = '<path d="M4 71Q28 21 71 45T126 71Z" fill="#78bf56"/>'
    if (house)
      scene += `<g transform="translate(1 2) scale(.62)">${homeArt(house)}</g>`
    if (bridge !== undefined)
      scene += `<g transform="translate(71 0) scale(.45)">${bridgeArt(bridge)}</g>`
    if (road) scene += openRoad(true)
  }
  return `<svg viewBox="0 0 130 86" aria-hidden="true"><ellipse cx="65" cy="73" rx="63" ry="11" fill="#65994c" opacity=".6"/>${scene}${tree}</svg>`
}
export function createTown(
  go: (id: Destination) => void,
  preview: (id: number) => string,
) {
  const map = document.querySelector<HTMLElement>('#town')!
  function drawRoad() {
    const width = map.clientWidth
    const height = map.clientHeight
    if (!width || !height) return
    // Place the road relative to the map, but use one scale for both axes.
    const scale = Math.max(0.58, Math.min(1.2, Math.min(width, height) / 760))
    const w = width / scale
    const h = height / scale
    const path =
      width > height
        ? `M${w * 0.184} ${h * 0.45} H${w * 0.816}
         Q${w * 0.945} ${h * 0.45} ${w * 0.945} ${h * 0.642} T${w * 0.816} ${h * 0.833}
         H${w * 0.184} Q${w * 0.055} ${h * 0.833} ${w * 0.055} ${h * 0.642} T${w * 0.184} ${h * 0.45}`
        : `M${w * 0.26} ${h * 0.35} H${w * 0.74}
         Q${w * 0.925} ${h * 0.35} ${w * 0.925} ${h * 0.495} T${w * 0.74} ${h * 0.64}
         H${w * 0.26} Q${w * 0.075} ${h * 0.64} ${w * 0.075} ${h * 0.788} T${w * 0.26} ${h * 0.936} H${w * 0.74}`
    map.querySelector('.lanes')?.remove()
    map.insertAdjacentHTML(
      'afterbegin',
      `<svg class="lanes" aria-hidden="true" viewBox="0 0 ${w} ${h}">
    <g fill="none" stroke-linecap="round">
    <path d="${path}" stroke="#fff9ce" stroke-width="45"/>
    <path d="${path}" stroke="#758da1" stroke-width="32"/>
    <path d="${path}" stroke="#fff" stroke-width="4" stroke-dasharray="14 16"/>
    </g>
    <g class="commuter">
     <animateMotion path="${path}" rotate="auto" dur="21s" repeatCount="indefinite"/>
     <rect x="-18" y="-11" width="36" height="22" rx="8" fill="#ffbe2a" stroke="#814e34" stroke-width="2"/>
     <rect x="-10" y="-9" width="21" height="18" rx="5" fill="#354f6c"/>
     <rect x="-6" y="-9" width="11" height="18" rx="2" fill="#ffdb57"/>
     <path stroke="#fff" stroke-width="4" d="M16-7V-3M16 7V3"/>
    </g></svg>`,
    )
  }
  window.addEventListener('resize', drawRoad)
  let area: keyof typeof areas | undefined
  function show(next = area) {
    area = next
    map.hidden = false
    if (area) {
      setHeader(districts.find((row) => row[0] === area)![1], '回小镇', () => {
        area = undefined
        show()
      })
    } else townHeader()
    const entries = area
      ? areas[area].map((key) => stops.find((row) => row[0] === key)!)
      : districts
    map.classList.toggle('three', entries.length === 3)
    map.classList.toggle('five', entries.length === 5)
    map.replaceChildren()
    drawRoad()
    const projects = construction()
    for (const [id, name, symbol, color] of entries) {
      const button = document.createElement('button')
      button.dataset.stop = id
      const badge =
        id === 'kart'
          ? `<svg viewBox="0 0 110 76" aria-hidden="true">
        <path d="M4 4h28v18H4zM78 4h28v18H78z" fill="white"/>
        <path d="M4 4h14v9H4zm14 9h14v9H18zM78 4h14v9H78zm14 9h14v9H92z" fill="#243455"/>
        <g stroke="#243455" stroke-width="4"><rect x="14" y="40" width="82" height="22" rx="6" fill="#ff5741"/>
        <circle cx="55" cy="27" r="22" fill="#ffdf40"/><rect x="38" y="21" width="34" height="14" rx="6" fill="#3683ad"/>
        <path d="M44 39h22l10 25H34z" fill="#ff4134"/><path d="M55 44v15" stroke="white" stroke-width="6"/>
        <rect x="7" y="36" width="18" height="32" rx="6"/><rect x="85" y="36" width="18" height="32" rx="6"/>
        <rect x="14" y="59" width="82" height="10" rx="5" fill="#ffb522"/></g></svg>`
          : id === 'play'
            ? '<svg viewBox="22 25 86 57" aria-hidden="true">' + car + '</svg>'
            : icon(symbol)
      const vehicle = vehicles[id]
      const art =
        vehicle !== undefined ? `<img alt="" src="${preview(vehicle)}">` : badge
      const hideBadge =
        ['house', 'mine', 'bridge'].includes(id) ||
        (id === 'road' && projects.road)
      const truck = id === 'works' && projects.built
      const previewClass = truck
        ? 'site-truck'
        : vehicle !== undefined
          ? 'vehicle-preview'
          : ''
      const overlay = hideBadge ? '' : `<i class="${previewClass}">${art}</i>`
      button.innerHTML =
        landmark(id, color, projects) + overlay + '<span>' + name + '</span>'
      const outcome = tripResult(id)
      if (outcome) {
        const scene = document.createElement('div')
        scene.className = 'trip-result'
        scene.innerHTML = outcome.art
        button.setAttribute('aria-description', outcome.message)
        button.append(scene)
      }
      button.onclick = () => {
        if (
          id === 'cars' ||
          id === 'works' ||
          id === 'city' ||
          id === 'rescue' ||
          id === 'trips'
        )
          show(id)
        else go(id)
      }
      map.append(button)
    }
  }
  return { map, show }
}
