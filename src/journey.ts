import './journey.css'
const routes = [
  { name: '海边', ground: '#ffe092', objects: ['⛵', '🌴', '🐚'] },
  { name: '城市', ground: '#a5d9ad', objects: ['🏢', '🚏', '🏫'] },
  { name: '森林', ground: '#80cf74', objects: ['🌲', '🦌', '🌳'] },
  { name: '工地', ground: '#e6bf82', objects: ['🚧', '🏗️', '🚜'] },
  { name: '农场', ground: '#b6d764', objects: ['🐑', '🌾', '🐄'] },
  { name: '雪地', ground: '#eefaff', objects: ['☃️', '🌲', '⛄'] },
  { name: '夜城', ground: '#485279', objects: ['🏢', '💡', '🏙️'] },
]
const weather = ['晴天', '下雨', '下雪', '夜晚', '彩虹']
const symbols = ['☀️', '🌧️', '❄️', '🌙', '🌈']
export function journey(
  ctx: CanvasRenderingContext2D,
  say: (text: string) => void,
) {
  let index = 0
  let sky = 0
  const panel = document.createElement('div')
  panel.id = 'route-options'
  panel.hidden = true
  panel.innerHTML =
    '<button aria-label="上一条路">◀</button><button class="route-name"></button><button aria-label="下一条路">▶</button><button class="weather"></button>'
  document.querySelector('main')!.append(panel)
  const [prev, name, next, change] = panel.querySelectorAll('button')
  function refresh() {
    name.textContent = routes[index].objects[0] + ' ' + routes[index].name
    change.textContent = symbols[sky] + ' ' + weather[sky]
  }
  function open(start: () => void) {
    panel.hidden = false
    function choose(delta: number) {
      index = (index + delta + routes.length) % routes.length
      sky = index === 5 ? 2 : index === 6 ? 3 : 0
      start()
    }
    prev.onclick = () => choose(-1)
    name.onclick = next.onclick = () => choose(1)
    change.onclick = () => {
      sky = (sky + 1) % weather.length
      refresh()
      say(weather[sky])
    }
    refresh()
  }
  function landscape(time: number, horizon: number) {
    const w = innerWidth,
      h = innerHeight
    const route = routes[index]
    const dark = sky === 3
    if (index !== 0 || sky !== 0) {
      const skyColor = ctx.createLinearGradient(0, 0, 0, horizon)
      skyColor.addColorStop(
        0,
        dark ? '#202851' : sky === 1 ? '#8daaca' : '#56c4ff',
      )
      skyColor.addColorStop(1, dark ? '#8f74bc' : '#fff9ce')
      ctx.fillStyle = skyColor
      ctx.fillRect(0, 0, w, horizon + 2)
      ctx.fillStyle = dark ? '#495676' : route.ground
      ctx.fillRect(0, horizon, w, h - horizon)
      if (sky === 4) {
        ;['#ff7872', '#ffd461', '#84df80', '#56b8ff', '#af84fb'].forEach(
          (color, i) => {
            ctx.beginPath()
            ctx.strokeStyle = color
            ctx.lineWidth = h * 0.018
            ctx.arc(
              w * 0.68,
              horizon,
              h * (0.23 - i * 0.017),
              Math.PI,
              Math.PI * 2,
            )
            ctx.stroke()
          },
        )
      }
      if (cityRoute()) {
        for (let i = 0; i < 16; i++) {
          const height = h * (0.07 + ((i * 13) % 8) * 0.016)
          ctx.fillStyle = dark
            ? '#374470'
            : ['#76accb', '#ffa68e', '#ffd472', '#7ecdaa'][i % 4]
          ctx.fillRect((i * w) / 16, horizon - height, w / 17, height)
          ctx.fillStyle = dark ? '#ffcf66' : '#e5faff'
          for (let j = 1; j < height / (h * 0.038); j++)
            ctx.fillRect(
              ((i + 0.23) * w) / 16,
              horizon - j * h * 0.038,
              w / 35,
              h * 0.019,
            )
        }
      } else {
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle =
            index === 5
              ? '#bedbe9'
              : index === 3
                ? '#ca9864'
                : dark
                  ? '#4b497d'
                  : '#65b889'
          ctx.beginPath()
          ctx.ellipse(
            (i * w) / 5,
            horizon,
            w * 0.16,
            h * (0.07 + (i % 3) * 0.036),
            0,
            Math.PI,
            2 * Math.PI,
          )
          ctx.fill()
        }
      }
    }
    ctx.textAlign = 'center'
    for (let side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const t = ((time * 0.25 + i / 5 + (side === 1 ? 0.09 : 0)) % 1) ** 2
        const x = w / 2 + side * (w * 0.12 + t * w * 0.72)
        const y = horizon + t * h * 0.64
        const size = Math.min(w, h) * (0.07 + t * 0.28)
        ctx.font = size + 'px sans-serif'
        ctx.fillText(route.objects[(i + (side === 1 ? 1 : 0)) % 3], x, y)
      }
    }
  }
  function cityRoute() {
    return index === 1 || index === 6
  }
  function overlays(time: number, center: number, horizon: number) {
    const t = time % (cityRoute() ? 26 : 24)
    const h = innerHeight,
      w = innerWidth
    if (cityRoute()) {
      const stop = t >= 6 && t < 8
      const y = h * 0.38
      ctx.fillStyle = '#304567'
      ctx.fillRect(center + w * 0.23, y - h * 0.18, h * 0.074, h * 0.16)
      for (const i of [0, 1]) {
        ctx.fillStyle =
          i === 0
            ? stop
              ? '#ff3d42'
              : '#752a3f'
            : stop
              ? '#265d59'
              : '#50ff93'
        ctx.beginPath()
        ctx.arc(
          center + w * 0.23 + h * 0.037,
          y - h * (0.14 - i * 0.08),
          h * 0.026,
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
      if (t < 10) {
        ctx.fillStyle = '#fff9db'
        for (let i = -3; i <= 3; i++)
          ctx.fillRect(
            center + (i - 0.35) * w * 0.037,
            h * 0.415,
            w * 0.024,
            h * 0.038,
          )
      }
    }
    if (index === 2 && t > 8 && t < 14) {
      ctx.save()
      const radius = Math.min(w, h) * (0.16 + (t - 8) * 0.15)
      ctx.beginPath()
      ctx.rect(0, 0, w, h)
      ctx.arc(center, horizon, radius, 0, Math.PI * 2)
      ctx.fillStyle = '#3c4d59'
      ctx.fill('evenodd')
      ctx.restore()
    }
    if (index === 3 && t > 9 && t < 12) {
      ctx.fillStyle = '#96532d'
      ctx.beginPath()
      ctx.ellipse(
        center,
        h * (0.35 + (t - 9) * 0.13),
        w * 0.16,
        h * 0.035,
        0,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
    if (sky === 1 || sky === 2) {
      ctx.fillStyle = '#fff'
      ctx.strokeStyle = '#ecfbff'
      ctx.lineWidth = 2
      for (let i = 0; i < 95; i++) {
        const x = (i * 73.7 + t * 15) % w,
          y = (i * 119 + t * (sky === 1 ? 340 : 58)) % h
        ctx.beginPath()
        if (sky === 2) {
          ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.moveTo(x, y)
          ctx.lineTo(x - 3, y + 10)
          ctx.stroke()
        }
      }
    }
  }
  return {
    reset() {
      index = 0
      sky = 0
    },
    open,
    landscape,
    overlays,
    close: () => {
      panel.hidden = true
    },
    get name() {
      return routes[index].name
    },
    get night() {
      return sky === 3
    },
    get muddy() {
      return index === 3 || sky === 1
    },
    stopped: (time: number) => cityRoute() && time % 26 >= 6 && time % 26 < 8,
    distance: (time: number) =>
      cityRoute()
        ? time -
          2 * Math.floor(time / 26) -
          Math.min(2, Math.max(0, (time % 26) - 6))
        : time,
  }
}
