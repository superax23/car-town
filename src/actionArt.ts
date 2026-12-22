import { icon } from './icons'

const art: Record<string, string> = {
  boost: '<path d="M26 3L7 28H21L17 45 42 17H27L34 3Z" fill="#fff377"/>',
  slow: '<path d="M7 12L24 25 41 12V23L24 37 7 23Z" fill="#ff8053"/>',
  window:
    '<path d="M4 36L10 9H38L44 36Z" fill="#77d6ff"/><path stroke="white" stroke-width="4" d="M14 26L21 17M26 26L33 17"/>',
  start:
    '<circle cx="24" cy="24" r="20" fill="#36c993"/><path d="M18 12L36 24 18 36Z" fill="white"/>',
  stop: '<path fill="#ff5950" d="M15 4H33L44 15V33L33 44H15L4 33V15Z"/><path stroke="white" stroke-width="7" d="M14 24H34"/>',
  repeat:
    '<path d="M38 21A15 15 0 1 1 27 9" stroke="#166ab3" stroke-width="8"/><path fill="#5ac9ff" d="M23 2L38 9 23 19Z"/>',
  ok: '<circle cx="24" cy="24" r="21" fill="#25b985"/><path d="M13 24L21 32 36 15" stroke="white" stroke-width="6"/>',
  grid: '<path fill="#ff7760" d="M5 5H20V20H5Z"/><path fill="#65dbac" d="M28 5H43V20H28Z"/><path fill="#7dcfff" d="M5 28H20V43H5Z"/><path fill="#ffce35" d="M28 28H43V43H28Z"/>',
  water:
    '<path fill="#40bcff" d="M24 3Q42 24 40 31C36 50 10 48 8 31Q6 24 24 3Z"/><path d="M16 30Q16 35 23 37" stroke="white" stroke-width="4"/>',
  phone:
    '<path fill="#ff685e" d="M6 10L14 4Q17 2 19 7L23 16 16 21Q20 29 28 32L33 25 44 31Q48 34 39 43C27 49 0 22 6 10Z"/><path d="M29 5Q42 7 43 20M28 12Q35 13 36 20"/>',
  bell: '<circle fill="#ff744f" cx="24" cy="38" r="6"/><path fill="#ffd447" d="M7 36Q12 29 12 19C12 2 36 2 36 19Q36 29 41 36Z"/><path d="M24 4V8M7 10L3 16M41 10L45 16"/>',
  siren:
    '<path fill="#ff534c" d="M10 36L13 17Q24 6 35 17L38 36Z"/><path d="M24 3V8M4 10L9 15M44 10L39 15"/><rect fill="#6ab8ff" x="6" y="35" width="36" height="7" rx="3"/><path stroke="white" d="M19 20L18 28"/>',
  signal:
    '<rect x="12" y="2" width="24" height="44" rx="8" fill="#284665"/><circle cx="24" cy="11" r="6" fill="#ff5745"/><circle cx="24" cy="24" r="6" fill="#ffd445"/><circle cx="24" cy="37" r="6" fill="#36df89"/>',
  walk: '<circle cx="26" cy="8" r="5" fill="#ffc576"/><path d="M10 22L20 16H27L36 23M25 18L21 29 11 40M21 29L31 32 35 41" stroke-width="6" stroke="#156698"/>',
  road: '<path fill="#537493" d="M16 5H32L44 43H4Z"/><path d="M24 11V19M24 28V37" stroke="white" stroke-width="4"/>',
  bag: '<rect x="7" y="13" width="34" height="29" rx="6" fill="#ff8b43"/><path d="M17 13V6H31V13M15 14V41M33 14V41M13 42V45M35 42V45"/>',
  belt: '<path fill="#79cbff" d="M11 37V9Q24 1 37 9V37Z"/><path d="M36 8L12 38" stroke-width="8"/><path d="M36 8L12 38" stroke="#ffd337" stroke-width="4"/><rect x="6" y="33" width="15" height="10" rx="2" fill="#ff6255"/>',
  tire: '<circle fill="#34516c" cx="24" cy="24" r="20"/><circle fill="#fff" cx="24" cy="24" r="12"/><circle fill="#ffb624" cx="24" cy="24" r="6"/>',
  fuel: '<path d="M31 18Q37 15 37 28T43 28V14L38 9" stroke-width="4"/><rect x="6" y="5" width="25" height="36" rx="5" fill="#ff6957"/><rect x="11" y="10" width="15" height="12" rx="2" fill="#c5f7ff"/><path d="M4 42H34" stroke-width="5"/>',
  charge:
    '<rect x="4" y="12" width="37" height="25" rx="5" fill="#43d89c"/><path d="M42 21H45V29H42"/><path fill="#ffeb55" d="M28 4L12 26H22L17 44 35 20H25Z"/>',
  hook: '<path d="M17 2V13M31 2V13M24 22V28Q12 27 16 38T34 34" stroke-width="5"/><rect x="10" y="10" width="28" height="13" rx="4" fill="#ffb72c"/><path d="M21 11L14 22M33 11L26 22"/>',
  ship: '<path d="M9 26V12H28V6H35V28" fill="#fff"/><path fill="#3bafff" d="M4 25H44L36 39H11Z"/><path d="M5 42Q11 37 17 42T29 42T43 42M14 18H17M22 18H25"/>',
  truck:
    '<path fill="#428dff" d="M5 34V10H28V18H37L44 28V34Z"/><rect x="5" y="7" width="23" height="23" rx="3" fill="#ffb739"/><path d="M32 20H37L41 27H32Z" fill="#c1ffff"/><circle cx="13" cy="36" r="6" fill="#fff"/><circle cx="36" cy="36" r="6" fill="#fff"/>',
  tree: '<path d="M24 27V43" stroke-width="7"/><path fill="#65d474" d="M24 4Q11 3 11 16C-5 32 19 37 24 31C37 38 51 26 37 16Q36 4 24 4Z"/>',
  shop: '<path fill="#fff" d="M7 16H41V42H7Z"/><path fill="#ff5950" d="M9 6H39L45 18Q39 26 32 19Q24 26 16 19Q9 26 3 18Z"/><path d="M17 41V28H31V41" fill="#8bdeff"/>',
  tower:
    '<path fill="#6dbbff" d="M10 44V5H38V44Z"/><path stroke-width="5" stroke="#fff" d="M18 14H20M28 14H30M18 24H20M28 24H30M18 34H20M28 34H30"/>',
  clinic:
    '<rect x="4" y="11" width="40" height="32" rx="7" fill="white"/><path d="M17 11V5H31V11"/><path d="M24 17V37M14 27H34" stroke="#ff5651" stroke-width="7"/>',
  hose: '<circle cx="19" cy="27" r="15" fill="#ff674b"/><circle cx="19" cy="27" r="7" fill="#fff"/><path d="M19 42H37V16" stroke-width="5"/><path fill="#73d8ff" d="M31 15V4H43V15Z"/>',
  flame:
    '<path fill="#ff653b" d="M9 20L17 25Q24 17 20 3C45 15 46 42 25 44Q3 43 9 20Z"/><path fill="#ffee65" d="M23 43Q14 40 24 25Q37 40 23 43Z"/>',
  cat: '<path fill="#ffbd66" d="M6 28L7 7 17 15H31L41 7 42 28Q41 43 24 43T6 28Z"/><path d="M16 25V28M32 25V28M20 33Q24 37 28 33"/>',
  lift: '<path d="M6 37H42M10 36L38 17M38 36L10 17" stroke-width="5"/><path d="M4 16H44V9H4Z" fill="#57ceff"/>',
  press:
    '<rect x="5" y="29" width="38" height="13" rx="5" fill="#ff6d58"/><path fill="#fff" d="M18 5H30V15H39L24 27 9 15H18Z"/>',
  wiper:
    '<path fill="#86ddff" d="M4 34L9 10H39L44 34Z"/><path d="M23 39L30 22M20 16L38 27" stroke-width="4"/>',
}
const names: Record<string, string> = {
  转一转: 'repeat',
  车窗: 'window',
  后备箱: 'bag',
  完成: 'ok',
  补路坑: 'road',
  拼化石: 'match',
  升梯: 'up',
  警灯: 'siren',
  看车厢: 'open',
  转轮: 'tire',
  顶灯: 'light',
  车门: 'open',
  起吊: 'hook',
  搅拌: 'repeat',
  抬铲: 'up',
  压路: 'road',
  挖土: 'helmet',
  洒水: 'water',
  收垃圾: 'truck',
  抬拖臂: 'up',
  开货门: 'open',
  放坡道: 'down',
  返回: 'back',
  再盖一次: 'repeat',
  左边桥柱: 'down',
  右边桥柱: 'down',
  左桥面: 'down',
  中间桥面: 'down',
  右桥面: 'down',
  开车过桥: 'logo',
  升起桥面: 'up',
  小船过桥: 'ship',
  出发: 'start',
  启动出发: 'start',
  绿灯出发: 'start',
  继续行驶: 'start',
  开始比赛: 'start',
  试车: 'drive',
  试一试: 'drive',
  去兜风: 'drive',
  再开一次: 'repeat',
  再洗一次: 'repeat',
  再玩一次: 'repeat',
  再跑一次: 'repeat',
  再建一次: 'repeat',
  再修一次: 'repeat',
  重新寻宝: 'repeat',
  再挖一次: 'repeat',
  换个任务: 'grid',
  回工地: 'helmet',
  换赛道: 'road',
  加速: 'boost',
  慢一点: 'slow',
  按喇叭: 'horn',
  雨刷: 'wiper',
  靠站停车: 'stop',
  靠边停车: 'stop',
  停车熄火: 'stop',
  熄火: 'stop',
  开门: 'open',
  关门: 'close',
  打开后门: 'open',
  关好后门: 'close',
  打开后备箱: 'open',
  放行李: 'bag',
  取行李: 'bag',
  系好安全带: 'belt',
  系安全带: 'belt',
  绿巴士: 'bus',
  蓝巴士: 'bus',
  取票进场: 'start',
  还票出场: 'right',
  便利店: 'shop',
  找车: 'logo',
  自由停: 'logo',
  看颜色: 'paint',
  比大小: 'truck',
  抬起汽车: 'up',
  放下汽车: 'down',
  检查完成: 'ok',
  加油: 'fuel',
  开始充电: 'charge',
  油量: 'fuel',
  电量: 'charge',
  轮胎: 'tire',
  清洁度: 'wash',
  自由吊装: 'hook',
  颜色配对: 'paint',
  运汽车: 'logo',
  货车进港: 'truck',
  挂上吊钩: 'hook',
  放到船上: 'ship',
  开船啦: 'horn',
  送到收藏馆: 'truck',
  装车: 'truck',
  卸货: 'truck',
  送包裹: 'box',
  红屋: 'house',
  蓝屋: 'house',
  红包裹: 'box',
  蓝包裹: 'box',
  红色: 'engine',
  橙色: 'engine',
  公园: 'tree',
  高楼: 'tower',
  商店: 'shop',
  小树着火: 'flame',
  小猫被困: 'cat',
  带上救援篮: 'lift',
  带上水管: 'hose',
  打开警灯: 'siren',
  升云梯: 'up',
  收云梯: 'down',
  转向火苗: 'flame',
  接水管: 'hose',
  加水: 'water',
  补水: 'water',
  补满水箱: 'water',
  打开水泵: 'water',
  左喷头: 'left',
  右喷头: 'right',
  向左: 'left',
  向右: 'right',
  接听电话: 'phone',
  接到求助: 'phone',
  按门铃: 'bell',
  交给医生: 'clinic',
  回到家人身边: 'house',
  指挥交通: 'signal',
  交通小课堂: 'road',
  红灯停: 'stop',
  绿灯行: 'start',
  让人先走: 'walk',
  礼让行人: 'walk',
  人行道: 'walk',
  车道: 'road',
  往右开: 'right',
  往上开: 'up',
  让救援车先走: 'siren',
  下个路口: 'road',
  放下拖臂: 'down',
  抬起前轮: 'up',
  放下小车: 'down',
  对准前轮: 'tire',
  装轮胎: 'tire',
  举高: 'up',
  倒垃圾: 'repeat',
  放回空桶: 'down',
  抓住桶: 'down',
  压一压: 'press',
  按住: 'press',
  升起救援篮: 'up',
  接回地面: 'down',
  接住小猫: 'cat',
  拉出担架: 'down',
  推入车厢: 'up',
  放下坡道: 'down',
  收起坡道: 'up',
  躺上担架: 'clinic',
  走上坡道: 'up',
}
export function actionArt(label: string) {
  const key = label.replace(/^(🟢|→|↑)\s*/, '')
  const name =
    names[key] ??
    (key.endsWith('上车')
      ? 'open'
      : key.endsWith('下车')
        ? 'close'
        : key.startsWith('插入')
          ? 'right'
          : key.startsWith('放回')
            ? 'left'
            : key.startsWith('打开')
              ? 'open'
              : key.startsWith('关好')
                ? 'close'
                : '')
  if (!name) return ''
  const tint = key.startsWith('蓝')
    ? '#409dff'
    : key.startsWith('红')
      ? '#ff6153'
      : key.startsWith('橙')
        ? '#ff983d'
        : '#4aca92'
  let shape = art[name]
  if (name === 'bus')
    shape =
      '<rect x="3" y="10" width="42" height="27" rx="6" fill="' +
      tint +
      '"/><path d="M9 16H39V26H9Z" fill="white"/><path d="M18 16V26M29 16V26"/><circle cx="13" cy="37" r="5" fill="#354860"/><circle cx="35" cy="37" r="5" fill="#354860"/>'
  if (name === 'engine')
    shape =
      '<rect x="3" y="15" width="42" height="22" rx="4" fill="' +
      tint +
      '"/><path d="M7 20H18V28H7Z" fill="#c9faff"/><path d="M9 15V10H16V15" fill="#ff3e47"/><path d="M20 14V6H43V14M27 6V14M35 6V14M21 9H42"/><path d="M26 22H40M26 27H40" stroke="#fff"/><circle cx="13" cy="37" r="6" fill="#354860"/><circle cx="35" cy="37" r="6" fill="#354860"/>'
  if (name === 'box')
    shape =
      '<path fill="' +
      tint +
      '" d="M5 14L24 5 43 14V36L24 44 5 36Z"/><path d="M5 14L24 22 43 14M24 22V44M15 10L33 18V26" stroke="#fff"/>'
  if (name === 'house')
    shape =
      '<path fill="' +
      tint +
      '" d="M6 21L24 5 42 21V42H6Z"/><path fill="#fff" d="M17 42V26H31V42Z"/>'
  if (name === 'open' || name === 'close')
    shape =
      '<rect x="5" y="5" width="38" height="38" rx="5" fill="#67cdf8"/><path fill="#fff" d="M24 5V43"/><path stroke-width="4" d="' +
      (name === 'open'
        ? 'M15 18L9 24 15 30M33 18L39 24 33 30'
        : 'M11 18L18 24 11 30M37 18L30 24 37 30') +
      '"/>'
  const angle: Record<string, number> = {
    right: 0,
    down: 90,
    left: 180,
    up: 270,
  }
  if (name in angle)
    shape =
      '<path transform="rotate(' +
      angle[name] +
      ' 24 24)" fill="#23bb89" d="M4 16H24V5L45 24 24 43V32H4Z"/>'
  return shape
    ? '<svg aria-hidden="true" viewBox="0 0 48 48" stroke="#214266" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none">' +
        shape +
        '</svg>'
    : icon(name)
}
export function illustrate(node: HTMLButtonElement, label: string) {
  node.toggleAttribute('data-replay', names[label] === 'repeat')
  const image = actionArt(label)
  node.classList.toggle('picture-action', !!image)
  node.textContent = label
  if (image) node.insertAdjacentHTML('afterbegin', image)
}
