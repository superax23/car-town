import {
  englishEnabled,
  listeningSet,
  rememberWord,
  type Speak,
} from './english'
import { storage, practice, seeVehicle } from './progress'
import { illustrate } from './actionArt'
import { guide, celebrate } from './guidance'
import { enableDragging } from './drag'
import { setHeader } from './header'
import { fleet, garages, palette, paintIndex } from './fleet'

export type Activity = 'garage' | 'match' | 'listen'
export function setupGames(
  preview: (id: number) => string,
  choose: (id: number, english: boolean) => void,
  exit: () => void,
  say: Speak,
  tone: (pitch: number) => void,
  muted: () => boolean,
  playSound: (id: number) => void,
) {
  const screen = document.querySelector<HTMLElement>('#games')!
  let english = englishEnabled()
  let page = garages.findIndex((group) =>
    group.ids.some((id) => fleet[id].name === storage.getItem('vehicle')),
  )
  if (page < 0) page = 0
  let timer = 0
  let updateListening: (() => void) | undefined
  let task: Activity = 'garage'
  let targets: number[] = []
  let rule = 0
  const rules = ['看轮廓', '看颜色', '比大小', '看用途']
  const groups = [
    [1, 2, 8],
    [15],
    [6, 14],
    [9, 12, 4, 10],
    [7, 11, 13, 16, 18],
    [19, 20],
  ]
  const big = [1, 3, 6, 7, 9, 11, 14, 15, 16, 18, 19, 20]
  const small = [0, 5, 8, 17]
  let index = 0
  function close() {
    clearTimeout(timer)
    updateListening = undefined
    screen.parentElement!.classList.remove('games-open')
    screen.hidden = true
    screen.replaceChildren()
  }
  function control(label: string, action: () => void, className = '') {
    const button = document.createElement('button')
    button.className = className
    button.textContent = label
    if (className === 'again') illustrate(button, label)
    button.onclick = action
    return button
  }
  function vehicle(id: number, action: () => void) {
    const item = control('', action, 'vehicle')
    item.setAttribute('aria-label', fleet[id].name)
    const thumb = new Image()
    thumb.src = preview(id)
    thumb.alt = ''
    thumb.draggable = false
    item.append(thumb)
    if (task === 'garage') {
      const label = document.createElement('strong')
      label.textContent = english ? fleet[id].english : fleet[id].name
      item.append(label)
    }
    return item
  }
  function header(title: string) {
    screen.innerHTML = '<div class="bar"></div>'
    const row = screen.firstElementChild!
    setHeader(
      { garage: '选车', listen: '听一听', match: '汽车回家' }[task],
      '返回上一级',
      exit,
    )
    if (title !== '三辆车都找到了！') return
    const heading = document.createElement('h2')
    heading.textContent = title
    row.append(heading)
  }
  function shuffled(ids: number[]) {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[ids[i], ids[j]] = [ids[j], ids[i]]
    }
    return ids
  }
  function round() {
    const match = task === 'match'
    const answer = targets[index]
    seeVehicle(answer)
    let visualUsed = false
    const naming = !match && rule === 0 && english
    const skill = (naming ? 'english' : task) + ':' + rule + ':' + answer
    const name = fleet[answer].name
    const word = english ? fleet[answer].english : name
    const sound = !match && rule === 1
    const group = garages.find((g) => g.ids.includes(answer))!
    const size = big.includes(answer)
    const prompt = match
      ? [
          '谁的停车位？',
          '哪辆车和圆圈同色？',
          size ? '找一辆大车' : '找一辆小车',
          group.title + '，是哪辆车？',
        ][rule]
      : sound
        ? '听声音，猜一猜'
        : english
          ? word
          : '找一找，' + name + '在哪里？'
    header(match ? '汽车回家' : '听一听')
    const counter = document.createElement('strong')
    counter.textContent = index + 1 + ' / 3'
    screen.querySelector('.bar')!.append(counter)
    let speechFailed = false
    const repeat = () =>
      sound && !muted()
        ? playSound(answer)
        : say(prompt, naming ? 'en-US' : 'zh-CN', () => {
            if (!clue.isConnected || solved || sound || match) return
            speechFailed = true
            updateListening?.()
          })
    const toggle = control(
      match ? rules[rule] + ' ↻' : (sound ? '听声音' : '听名字') + ' ↻',
      () => {
        if (solved) return
        clearTimeout(timer)
        rule = (rule + 1) % (match ? 4 : 2)
        index = 0
        startRounds()
      },
      'change-rule',
    )
    screen.querySelector('.bar')!.prepend(toggle)

    const clue = control('', repeat, 'clue')
    clue.setAttribute('aria-label', '重播题目')
    const image = new Image()
    image.src = preview(answer)
    image.alt = ''
    image.draggable = false
    const message = document.createElement('span')
    message.setAttribute('role', 'status')
    message.textContent = prompt
    clue.append(image, message)
    if (match && rule !== 0) {
      const sample = document.createElement('span')
      sample.className = 'sample-rule'
      if (rule === 1) sample.style.background = palette[paintIndex(answer)]
      else if (rule === 2) sample.textContent = size ? '🚌' : '🚗'
      else sample.textContent = group.icon
      clue.prepend(sample)
      image.hidden = true
    }
    if (!match) {
      // Muting mid-round must not leave a silent question mark.
      updateListening = () => {
        const visual =
          muted() ||
          speechFailed ||
          (!sound &&
            (!window.speechSynthesis || !window.SpeechSynthesisUtterance))
        visualUsed ||= visual
        image.hidden = !visual
        clue.classList.toggle('listen-hidden', !visual)
        message.textContent = visual ? '看看影子，找一找' : prompt
        if (visual) delete clue.dataset.demo
        else
          guide(clue, {
            skill,
            voice: '点问号，再听一次吧',
          })
      }
      updateListening()
    }
    const cards = document.createElement('div')
    cards.className = 'answers'
    screen.append(clue, cards)
    // Avoid presenting nearly identical silhouettes in a shape puzzle.
    const similar = [
      [6, 14],
      [0, 5, 8, 17],
      [2, 3, 16, 19, 20],
      [9, 15],
    ]
    const family = similar.find((group) => group.includes(answer)) || [answer]
    const others = fleet
      .map((_, i) => i)
      .filter((id) => {
        if (sound)
          return (
            !groups.find((g) => g.includes(answer))!.includes(id) &&
            groups.some((g) => g.includes(id))
          )
        if (!match) return !family.includes(id)
        if (rule === 1) return paintIndex(id) !== paintIndex(answer)
        if (rule === 2) return size ? small.includes(id) : big.includes(id)
        if (rule === 3) return !group.ids.includes(id)
        return !family.includes(id)
      })
    const ids = shuffled(others).slice(0, index === 0 ? 1 : 2)
    let misses = 0
    let solved = false
    function guess(id: number) {
      if (solved) return
      clearTimeout(timer)
      if (id !== answer) {
        const hint = '这是' + fleet[id].name + '，再试试吧！'
        say(hint)
        misses++
        if (misses >= 2 && (!match || rule === 0)) {
          image.hidden = false
          updateListening = undefined
          clue.classList.remove('listen-hidden')
          clue.classList.add('preview')
          delete clue.dataset.demo
        }
        message.textContent = hint
        timer = window.setTimeout(() => {
          if (updateListening) updateListening()
          else message.textContent = prompt
        }, 1500)
        return
      }
      solved = true
      practice(skill, visualUsed ? 'visual' : misses ? 'help' : 'solo')
      if (naming && !visualUsed) rememberWord(answer, misses === 0)
      updateListening = undefined
      delete clue.dataset.demo
      celebrate(clue)
      clue.onclick = null
      clue.classList.remove('listen-hidden')
      clue.classList.add('solved')
      clue.querySelector('.sample-rule')?.remove()
      image.hidden = false
      message.textContent = naming ? word : '找到了，' + name + '！'
      if (naming) say(word, 'en-US')
      else say(name + '，找到了！')
      tone(710)
      timer = window.setTimeout(() => {
        index++
        if (index < 3) round()
        else {
          header('三辆车都找到了！')
          const row = document.createElement('div')
          row.className = 'answers'
          for (const id of targets.slice(0, 3))
            row.append(vehicle(id, () => choose(id, english)))
          const endings = document.createElement('div')
          endings.className = 'answers'
          endings.append(control('再玩一次', () => open(task), 'again'))
          screen.append(row, endings)
          say('真棒！三辆车都找到了。')
        }
      }, 1750)
    }
    for (const id of shuffled([...ids, answer])) {
      const option = vehicle(id, () => guess(id))
      cards.append(option)
      if (match) enableDragging(option, clue, () => guess(id))
    }
    if (match) say(rule === 0 ? '看看影子，哪辆车能停进来？' : prompt)
    else repeat()
  }
  function startRounds() {
    targets = shuffled(fleet.map((_, i) => i))
    if (task === 'listen' && rule === 0 && english)
      targets = listeningSet(targets)
    if (task === 'listen' && rule === 1)
      targets = shuffled(groups.map((group) => shuffled(group)[0]))
    if (
      task === 'match' &&
      rule === 1 &&
      new Set(targets.map(paintIndex)).size === 1
    )
      rule = 2
    if (task === 'match' && rule === 2) targets = shuffled([...big, ...small])
    round()
  }
  function open(activity: Activity) {
    close()
    english = englishEnabled()
    task = activity
    screen.dataset.task = task
    screen.parentElement!.classList.add('games-open')
    screen.hidden = false
    if (task === 'garage') {
      header('选一辆车')
      const language = control(
        english ? '中文' : 'English',
        () => {
          english = !english
          storage.setItem('vehicleLanguage', english ? 'en' : 'zh')
          open('garage')
        },
        'language',
      )
      const tabs = document.createElement('div')
      tabs.className = 'categories'
      const row = document.createElement('div')
      row.className = 'collection'
      function showGroup(next: number) {
        page = next
        Array.from(tabs.querySelectorAll('button:not(.language)')).forEach(
          (tab, i) => tab.setAttribute('aria-pressed', String(i === next)),
        )
        row.classList.toggle('trio', garages[page].ids.length === 3)
        row.replaceChildren(
          ...garages[page].ids.map((id) =>
            vehicle(id, () => choose(id, english)),
          ),
        )
      }
      garages.forEach(({ title, icon }, i) => {
        const tab = control(title, () => {
          showGroup(i)
          say(title)
        })
        const badge = document.createElement('span')
        badge.textContent = icon
        tab.prepend(badge)
        tab.setAttribute('aria-label', title)
        tabs.append(tab)
      })
      tabs.append(language)
      screen.append(tabs, row)
      showGroup(page)
      say(
        english ? 'Pick a vehicle' : '想玩哪辆车？',
        english ? 'en-US' : 'zh-CN',
      )
    } else {
      index = 0
      rule = 0
      startRounds()
    }
  }
  return { open, close, soundChanged: () => updateListening?.() }
}
