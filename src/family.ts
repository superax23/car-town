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

const symbols = {
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  compass:
    '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.6 5.4L8 16l2.6-5.4Z"/>',
  archive:
    '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10q0 1 1 1h12q1 0 1-1V9m-9 4h4"/>',
  bell: '<path fill="#ffca46" d="M6 10a6 6 0 0 1 12 0c0 5 2.5 5 2.5 7q0 1-1.5 1H5q-1.5 0-1.5-1C3.5 15 6 15 6 10Z"/><path d="M12 2v2m-2 17q2 1.5 4 0"/>',
  refresh:
    '<path d="M20 11a8 8 0 0 0-14-4L4 9m0-5v5h5m-5 4a8 8 0 0 0 14 4l2-2m0 5v-5h-5"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4"/>',
  folder:
    '<path d="M3 18V6q0-2 2-2h5l3 3h6q2 0 2 2v1M3 19l2-8h17l-2 8q0 1-2 1H5q-2 0-2-1Z"/>',
}

function symbol(name: keyof typeof symbols) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${symbols[name]}</svg>`
}

function minutes(ms: number) {
  return ms > 0 && ms < 60000 ? '&lt;1' : String(Math.floor(ms / 60000))
}

function summaryTime(ms: number) {
  return `<strong>${minutes(ms)}</strong> 分钟`
}

function timePage(page: HTMLElement, update: () => void) {
  const days = usageWeek()
  const max = Math.max(60000, ...days.map((d) => d.ms))
  const total = days.reduce((sum, day) => sum + day.ms, 0)
  const bars = days.map(({ day, ms }, i) => {
    const date = day.toLocaleDateString('zh-CN')
    const label = i === 6 ? '今天' : '周' + '日一二三四五六'[day.getDay()]
    const value = ms > 0 && ms < 60000 ? '不到 1' : minutes(ms)
    return `<button aria-pressed="${i === 6}" aria-label="${label}，${date}，${value} 分钟">
      <small>${minutes(ms)}</small>
      <i style="--amount:${ms ? Math.max(8, (100 * ms) / max) : 0}%"></i>
      <span>${label}</span>
    </button>`
  })
  page.innerHTML = `<div class="family-columns family-time">
    <section>
      <div class="week-chart">
        <div class="week-summary">
          <div class="day-summary"><span>今天玩了</span>${summaryTime(days[6].ms)}</div>
          <div><span>近 7 天合计</span>${summaryTime(total)}</div>
        </div>
        <div class="week-bars" role="group" aria-label="按日期查看使用时间">${bars.join('')}</div>
      </div>
      <p>仅统计前台游玩时间，地图、家长中心、结束页和超过 1 分钟的闲置时间除外。</p>
    </section>
    <section class="family-reminders">
      <h3>${symbol('bell')}休息提醒</h3>
      <div class="reminder-settings"></div>
      <p>一局结束或返回地图时提醒，不锁屏。休息 5 分钟后重算连续时长，累计提醒每天一次。</p>
    </section>
  </div>`
  const summary = page.querySelector('.day-summary')!
  const dayButtons =
    page.querySelectorAll<HTMLButtonElement>('.week-bars button')
  dayButtons.forEach((button, index) => {
    button.onclick = () => {
      const { day, ms } = days[index]
      summary.innerHTML = `<span>${day.toLocaleDateString('zh-CN')}</span>${summaryTime(ms)}`
      for (const item of dayButtons)
        item.setAttribute('aria-pressed', String(item === button))
    }
  })

  const settings = page.querySelector('.reminder-settings')!
  for (const reminder of reminders) {
    const group = document.createElement('fieldset')
    const legend = document.createElement('legend')
    legend.innerHTML = `${reminder.label}<small>（分钟）</small>`
    const options = document.createElement('div')
    const selected = settingMinutes(reminder)
    for (const option of reminder.options) {
      const label = document.createElement('label')
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = reminder.key
      radio.value = String(option)
      radio.checked = option === selected
      radio.setAttribute('aria-label', option ? option + ' 分钟' : '关闭')
      radio.onchange = () => {
        storage.setItem(reminder.key, radio.value)
        update()
      }
      const text = document.createElement('span')
      text.textContent = option ? String(option) : '关闭'
      label.append(radio, text)
      options.append(label)
    }
    group.append(legend, options)
    settings.append(group)
  }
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
  const vehicles = seen.map((car) => `<span>${car.name}</span>`).join('、')
  page.innerHTML = `<div class="family-columns family-records">
    <aside>
      <h3>${icon('light')}亲子活动</h3>
      <button>${symbol('refresh')}换个主意</button>
      <div aria-live="polite">${ideas[0]}</div>
    </aside>
    <section>
      <h3>${icon('logo')}探索过的车辆</h3>
      <p>${vehicles || '还没有车辆记录。'}</p>
    </section>
    <section>
      <h3>${icon('match')}小镇的变化</h3>
      ${built.length ? '<p>建好了' + built.join('、') + '。</p>' : ''}
      ${results.map((result) => '<div class="family-result">' + result.art + result.message + '</div>').join('')}
      ${!built.length && !results.length ? '<p>建好房子、桥、公路，或完成城市和救援任务后，可以在这里回顾。</p>' : ''}
    </section>
    <section>
      <h3>${icon('listen')}练习记录</h3>
    ${
      practice.length
        ? `<table><thead><tr><th>内容</th><th>直接完成</th><th>提示或重试</th><th>看图辅助</th></tr></thead>
    <tbody>${practice.join('')}</tbody></table>
    <p>每个练习项只保留最近一次的操作方式。一起换辆车试试，看看孩子能否认出相同的用途。</p>`
        : '<p>配对、听车名或操作工程车后，可查看练习方式。</p>'
    }
    ${review.length ? '<p>可以再听听 ' + review.map((car) => car.english).join('、') + '</p>' : ''}
    </section>
  </div>`
  let idea = 0
  page.querySelector('button')!.onclick = () => {
    idea = (idea + 1) % ideas.length
    page.querySelector('aside div')!.textContent = ideas[idea]
  }
}

function backupPage(page: HTMLElement) {
  page.innerHTML = `<div class="family-columns family-backup">
    <section>
    <h3>${icon('match')}备份我的小镇</h3>
    <p>保存车辆装扮和车况、小镇建设、任务成果、练习记录及偏好设置。使用时长只保留在当前浏览器。</p>
    <button class="family-primary">${symbol('download')}导出存档</button>
    <p role="status"></p>
    </section>
    <section>
    <h3>${symbol('archive')}从文件恢复</h3>
    <p>选择汽车小镇导出的 JSON 文件，确认后才会替换当前进度。建议先备份。</p>
    <input type="file" hidden accept=".json,application/json">
    <button class="choose-save">${symbol('folder')}选择存档文件</button>
    <div class="restore-save" aria-live="polite"></div>
    </section>
    </div>`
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
  dialog.innerHTML = `<div class="family-heading">
    <h2 id="family-title">家长中心</h2>
    <div class="family-car">${icon('logo')}</div>
    <button aria-label="关闭家长中心" autofocus>${symbol('close')}</button></div>
    <div class="family-tabs" role="group" aria-label="家长中心栏目">
      <button>${symbol('clock')}使用时间</button>
      <button>${symbol('compass')}探索记录</button>
      <button>${symbol('archive')}存档备份</button>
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
  return function openFamily() {
    show(0)
    dialog.showModal()
  }
}
