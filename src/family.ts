import { downloadSave, practiceGroups, readSave } from './backup'
import { cityTasks, rescueTasks, tripResult } from './cityResults'
import { fleet } from './fleet'
import { icon } from './icons'
import { reminders, settingMinutes, trackPlay, usageWeek } from './playTime'
import {
  completedBridge,
  completedHouse,
  hasSeenVehicle,
  hasTemporaryData,
  prefix,
  roadOpen,
  storage,
} from './progress'
import './family.css'

function onTitleHold(town: HTMLElement, open: () => void) {
  const title = document.querySelector<HTMLElement>('#scene-header h1')!
  const home = document.querySelector<HTMLElement>('#home')!
  const atHome = () => home.hidden && !town.hidden && !document.hidden
  let timer = 0
  let start: PointerEvent | undefined
  function cancel() {
    clearTimeout(timer)
    start = undefined
    title.classList.remove('holding')
  }
  function begin() {
    title.classList.add('holding')
    timer = window.setTimeout(() => {
      cancel()
      if (atHome()) open()
    }, 1500)
  }
  window.addEventListener('pointerdown', cancel, true)
  title.onpointerdown = (event) => {
    if (!atHome() || !event.isPrimary || event.button !== 0) return
    title.setPointerCapture(event.pointerId)
    start = event
    begin()
  }
  title.onpointermove = (event) => {
    if (
      start &&
      Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) >
        12
    )
      cancel()
  }
  title.onpointerup = cancel
  title.onpointercancel = cancel
  title.onlostpointercapture = cancel
  title.oncontextmenu = (event) => event.preventDefault()
  title.onkeydown = (event) => {
    if ((event.key === 'Enter' || event.key === ' ') && atHome()) {
      event.preventDefault()
      if (!event.repeat) {
        cancel()
        begin()
      }
    }
  }
  title.onkeyup = cancel
  title.onblur = cancel
  window.addEventListener('blur', cancel)
  document.addEventListener('visibilitychange', cancel)
  new MutationObserver(cancel).observe(home, {
    attributes: true,
    attributeFilter: ['hidden'],
  })
}

function duration(ms: number) {
  if (ms > 0 && ms < 60000) return '不到 1 分钟'
  return Math.floor(ms / 60000) + ' 分钟'
}

function timePage(page: HTMLElement, update: () => void) {
  const days = usageWeek()
  const max = Math.max(60000, ...days.map((d) => d.ms))
  page.innerHTML = `<div class="week-summary">
    <div>今天玩了<strong>${duration(days[6].ms)}</strong></div>
    <span>近 7 天合计 ${duration(days.reduce((total, d) => total + d.ms, 0))}</span>
    </div>
    <div class="week-bars">${days
      .map(
        ({ day, ms }, i) => `
      <div aria-label="${day.toLocaleDateString('zh-CN')}，${duration(ms)}">
        <small>${ms && ms < 60000 ? '&lt;1' : Math.floor(ms / 60000)}</small>
        <i style="height:${ms ? Math.max(5, (58 * ms) / max) : 3}px"></i>
        <span>${i === 6 ? '今天' : day.getMonth() + 1 + '/' + day.getDate()}</span>
      </div>`,
      )
      .join('')}
    </div>
    <p>只统计前台游戏时间。地图、家长中心、结束画面和超过 1 分钟的无操作时间不计入。</p>
    <h3>休息提醒</h3>`
  for (const reminder of reminders) {
    const row = document.createElement('label')
    row.textContent = reminder.label
    const select = document.createElement('select')
    for (const option of reminder.options)
      select.add(new Option(option ? option + ' 分钟' : '关闭', String(option)))
    select.value = String(settingMinutes(reminder))
    select.onchange = () => {
      storage.setItem(reminder.key, select.value)
      update()
    }
    row.append(select)
    page.append(row)
  }
  page.insertAdjacentHTML(
    'beforeend',
    '<p>一局结束或返回地图时提醒，不锁屏。停玩 5 分钟后重新计算连续时间。每日提醒一天只出现一次。</p>',
  )
}

function recordsPage(page: HTMLElement) {
  const seen = fleet.filter((_, id) => hasSeenVehicle(id))
  const review = fleet.filter(
    (_, id) => storage.getItem(prefix + 'english:review:' + id) === 'review',
  )
  const built = [
    completedHouse() && '房子',
    completedBridge() !== undefined && '桥',
    roadOpen() && '公路',
  ].filter(Boolean)
  const results = [...cityTasks, ...rescueTasks]
    .map(tripResult)
    .filter((r) => r !== undefined)
  const practice = []
  for (const [label, keys] of practiceGroups) {
    const records = keys.map((key) => storage.getItem(key))
    const solo = records.filter((r) => r === 'solo').length
    const help = records.filter((r) => r === 'help').length
    const visual = records.filter((r) => r === 'visual').length
    if (solo + help + visual)
      practice.push(
        `<tr><th scope="row">${label}</th><td>${solo}</td><td>${help}</td><td>${visual}</td></tr>`,
      )
  }
  const ideas = [
    '找两辆玩具车，说说它们能帮谁做什么，再交换角色演一演。',
    '一起给玩具车擦一擦，猜猜轮子和车顶哪里更容易沾上泥。',
  ]
  if (built.length)
    ideas.unshift(
      '用积木搭一座桥，让孩子试试怎样让小车从桥上过、小船从桥下过。',
    )
  if (tripResult('city'))
    ideas.unshift(
      '用纸画一个站台，让孩子把玩偶放在安全的候车位置，等车停稳再上车。',
    )
  if (tripResult('rescue'))
    ideas.unshift('让玩偶遇到一点小麻烦，问问孩子会请哪辆车来帮忙，为什么。')
  if (review.length)
    ideas.unshift(
      '一起找找 ' +
        review[0].english +
        '（' +
        review[0].name +
        '）。换个颜色，看看孩子还能不能认出来。',
    )
  page.innerHTML = `<aside><h3>放下屏幕，一起试试</h3><div>${ideas[0]}</div><button>换个主意</button></aside>
    <h3>探索过的车辆</h3><p>${seen.map((car) => car.name).join('、') || '还没有车辆记录。'}</p>
    <h3>小镇的变化</h3>
    ${built.length ? '<p>建好了' + built.join('、') + '。</p>' : ''}
    ${results.map((result) => '<div class="family-result">' + result.art + result.message + '</div>').join('')}
    ${!built.length && !results.length ? '<p>建好房子、桥、公路，或完成城市和救援任务后，可以在这里回顾。</p>' : ''}
    <h3>练习记录</h3>
    ${
      practice.length
        ? `<table><thead><tr><th>内容</th><th>直接完成</th><th>提示或重试</th><th>看图辅助</th></tr></thead>
    <tbody>${practice.join('')}</tbody></table>
    <p>每个练习项只保留最近一次的操作方式。一起换辆车试试，看看孩子能否认出相同的用途。</p>`
        : '<p>配对、听车名或操作工程车后，这里会显示练习方式。</p>'
    }
    ${review.length ? '<p>可以再听听 ' + review.map((car) => car.english).join('、') + '</p>' : ''}`
  let idea = 0
  page.querySelector('button')!.onclick = () => {
    idea = (idea + 1) % ideas.length
    page.querySelector('aside div')!.textContent = ideas[idea]
  }
}

function backupPage(page: HTMLElement) {
  page.innerHTML = `<h3>把小镇带到另一台设备</h3>
    <p>存档包含车辆装扮和车况、小镇建设、任务成果、练习记录及偏好设置。使用时长只留在当前浏览器。</p>
    <button class="family-primary">导出存档</button>
    <p role="status"></p>
    <h3>从文件恢复</h3>
    <p>选择汽车小镇导出的 JSON 文件。确认恢复前，建议先导出当前存档。</p>
    <input type="file" hidden accept=".json,application/json">
    <button class="choose-save">选择存档文件</button>
    <div class="restore-save" aria-live="polite"></div>`
  const message = page.querySelector<HTMLElement>('[role=status]')!
  const file = page.querySelector('input')!
  const choose = page.querySelector<HTMLButtonElement>('.choose-save')!
  const preview = page.querySelector<HTMLElement>('.restore-save')!
  page.querySelector('button')!.onclick = () => {
    try {
      downloadSave()
      message.textContent = '请在浏览器下载列表或“文件”中确认存档已保存。'
    } catch {
      message.textContent = '无法下载，请检查浏览器的下载权限。'
    }
  }
  choose.onclick = () => {
    preview.replaceChildren()
    file.value = ''
    file.click()
  }
  file.onchange = async () => {
    const selected = file.files?.[0]
    if (!selected) return
    choose.disabled = true
    try {
      const save = await readSave(selected)
      if (!preview.isConnected) return
      preview.innerHTML = `<h3>确认恢复存档？</h3><p></p>
        <p>恢复将替换本机全部游戏进度和设置，随后自动刷新。使用时长保留。</p>
        <div><button>取消</button><button class="confirm-restore">确认恢复</button></div>`
      preview.querySelector('p')!.textContent = save.date + ' · ' + save.vehicle
      preview.querySelector('button')!.onclick = () => {
        preview.replaceChildren()
        choose.focus()
      }
      preview.querySelector<HTMLButtonElement>('.confirm-restore')!.onclick =
        () => {
          try {
            save.restore()
            window.location.reload()
          } catch {
            preview.textContent =
              '恢复失败，请先导出当前存档，检查浏览器的存储权限和剩余空间。'
          }
        }
    } catch (error) {
      preview.textContent =
        error instanceof Error ? error.message : '存档读取失败。'
    } finally {
      choose.disabled = false
      if (preview.isConnected) preview.scrollIntoView({ block: 'nearest' })
    }
  }
}

export function setupFamily(town: HTMLElement, say: (text: string) => void) {
  const update = trackPlay(town, say)
  const dialog = document.createElement('dialog')
  dialog.id = 'family'
  dialog.setAttribute('aria-labelledby', 'family-title')
  dialog.innerHTML = `<div class="family-heading">${icon('logo')}<h2 id="family-title">家长中心</h2>
    <button aria-label="关闭家长中心" autofocus>×</button></div>
    <div class="family-tabs" role="group" aria-label="家长中心栏目">
      <button>使用时间</button><button>探索记录</button><button>存档备份</button>
    </div>
    <div class="family-scroll"><p role="alert" hidden>浏览器无法保存部分数据，请在离开前导出存档。</p>
    <div class="family-page"></div></div>`
  document.body.append(dialog)
  const page = dialog.querySelector<HTMLElement>('.family-page')!
  const tabs = dialog.querySelectorAll<HTMLButtonElement>('.family-tabs button')
  const warning = dialog.querySelector<HTMLElement>('[role=alert]')!
  function show(index: number) {
    tabs.forEach((tab, i) =>
      tab.setAttribute('aria-pressed', String(i === index)),
    )
    if (index === 0)
      timePage(page, () => {
        update()
        warning.hidden = !hasTemporaryData()
      })
    if (index === 1) recordsPage(page)
    if (index === 2) backupPage(page)
    warning.hidden = !hasTemporaryData()
    page.parentElement!.scrollTop = 0
  }
  tabs.forEach((tab, i) => (tab.onclick = () => show(i)))
  dialog.querySelector('button')!.onclick = () => dialog.close()
  dialog.onclose = () => page.replaceChildren()
  onTitleHold(town, () => {
    show(0)
    dialog.showModal()
  })
}
