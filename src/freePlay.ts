const controls = [
  ['铲起', '放下', '在沙堆上铲土，向左开到货车旁，再放下铲斗。'],
  ['卸土', '收斗', '开到喜欢的位置，抬起车斗倒土吧！'],
  ['抬铲', '落铲', '放下推铲，向左开，把小土堆推平。'],
  ['搅拌', '停止', '转动搅拌筒，一边开车一边浇筑路沿。'],
  ['开滚筒', '停止', '打开滚筒，向左开，把路面压平。'],
  ['吊起', '放下', '上下拖动吊钩，左右移动星星路牌。'],
]
const clamp = (value: number) => Math.max(0, Math.min(1, value))
export function freePlay(
  panel: HTMLElement,
  tone: (hz: number, duration: number) => void,
) {
  let index = 0
  let dragStart = { travel: 0, lift: 0 }
  function initial() {
    return {
      travel: 0,
      lift: 0,
      target: 0,
      height: 0,
      carrying: false,
      loads: 0,
      worked: new Set<number>(),
      drop: -1,
    }
  }
  const states = controls.map(initial)
  let state = states[0]
  const [left, right, tool, reset] = panel.querySelectorAll('button')
  function updateLabel() {
    const raised = state.height >= 0.5
    tool.textContent = controls[index][raised ? 1 : 0]
    tool.setAttribute('aria-pressed', String(raised))
  }
  function toggle() {
    state.height = state.height >= 0.5 ? 0 : 1
    tone(state.height ? 450 : 260, 0.16)
    updateLabel()
  }
  function steer(button: HTMLButtonElement, direction: number) {
    // A tap moves one step. Keeping the button down drives to the edge.
    let held = false
    button.onpointerdown = (e) => {
      if (!e.isPrimary) return
      held = true
      button.setPointerCapture(e.pointerId)
      state.target = direction > 0 ? 1 : 0
      tone(185, 0.14)
    }
    button.onlostpointercapture = () => {
      if (!held) return
      held = false
      state.target = clamp(state.travel + direction * 0.16)
    }
    button.onclick = (e) => {
      if (!e.detail) state.target = clamp(state.target + direction * 0.25)
    }
  }
  steer(left, 1)
  steer(right, -1)
  tool.onclick = toggle
  reset.onclick = () => {
    state = states[index] = initial()
    tone(560, 0.15)
    updateLabel()
  }
  function select(i: number) {
    index = i
    state = states[i]
    state.target = state.travel
    updateLabel()
    return controls[i][2]
  }
  function begin() {
    dragStart = { travel: state.travel, lift: state.lift }
  }
  function drag(dx: number, dy: number) {
    if (Math.abs(dx) >= Math.abs(dy)) {
      state.target = clamp(
        dragStart.travel - dx / Math.min(innerWidth * 0.5, innerHeight * 0.78),
      )
    } else {
      state.height = clamp(
        dragStart.lift - dy / Math.min(innerHeight * 0.22, innerWidth * 0.42),
      )
      updateLabel()
    }
  }
  function frame(dt: number) {
    const approach = (from: number, to: number, speed: number) =>
      from + Math.sign(to - from) * Math.min(Math.abs(to - from), speed * dt)
    const s = state
    s.travel = approach(s.travel, s.target, 0.52)
    s.lift = approach(s.lift, s.height, 1.55)
    if (index === 0) {
      if (s.lift > 0.22 && s.travel < 0.35 && s.loads < 3) s.carrying = true
      if (s.carrying && s.travel > 0.68 && s.lift < 0.55 && s.height < 0.5) {
        s.loads++
        s.carrying = false
        tone(740, 0.22)
      }
      if (s.lift < 0.1) s.carrying = false
    }
    if (index === 1 && s.drop < 0 && s.lift > 0.55) {
      s.drop = s.travel
      tone(340, 0.18)
    }
    if (
      (index === 2 && s.lift < 0.35) ||
      ((index === 3 || index === 4) && s.lift > 0.1)
    ) {
      // Half-unit sections under the blade, chute or roller.
      const contact =
        index === 3 ? 6.49 - 9.3 * s.travel : 3.55 - 10.35 * s.travel
      for (
        let tile = Math.round(contact * 2) - 1;
        tile <= Math.round(contact * 2) + 1;
        tile++
      )
        s.worked.add(tile)
    }
    return s
  }
  return { select, begin, drag, toggle, frame }
}
export type FreePose = ReturnType<ReturnType<typeof freePlay>['frame']>
