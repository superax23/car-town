/// <reference types="vite/client" />
import { energyOf } from './condition'
import hornUrl from './audio/horn.wav?inline'

const activeEffect = new WeakMap<AudioContext, GainNode>()
const heavyVehicles = new Set([
  1, 3, 4, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 18,
])

// Start playback directly in the tap handler, even if Web Audio is interrupted.
// One player lets rapid taps restart the horn without stacking the volume.
const horn = new Audio(hornUrl)
horn.preservesPitch = false
export async function playHorn(id: number) {
  horn.playbackRate = heavyVehicles.has(id) ? 0.8 : id === 17 ? 1.2 : 1
  if (horn.currentTime) horn.currentTime = 0
  return horn.play()
}

export function stopHorn() {
  if (!horn.paused) horn.pause()
}

export function vehicleSound(
  ctx: AudioContext,
  id: number,
  action: 'start' | 'horn' | 'work' | 'water' | 'machine' | 'ship',
) {
  const heavy = heavyVehicles.has(id)
  const now = ctx.currentTime
  const output = ctx.createGain()
  output.connect(ctx.destination)
  // Fade the previous vehicle effect on repeated taps.
  activeEffect.get(ctx)?.gain.setTargetAtTime(0, now, 0.008)
  activeEffect.set(ctx, output)
  function envelope(
    source: AudioNode,
    delay: number,
    duration: number,
    volume: number,
  ) {
    const gain = ctx.createGain()
    const t = now + delay
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(volume, t + 0.018)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    source.connect(gain).connect(output)
  }
  function note(
    from: number,
    to: number,
    length: number,
    delay = 0,
    volume = 0.07,
  ) {
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(from, now + delay)
    osc.frequency.exponentialRampToValueAtTime(to, now + delay + length)
    envelope(osc, delay, length, volume)
    osc.start(now + delay)
    osc.stop(now + delay + length)
  }
  function rustle(frequency: number, length: number, delay = 0) {
    const buffer = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * length),
      ctx.sampleRate,
    )
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    source.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    source.connect(filter)
    envelope(filter, delay, length, 0.13)
    source.start(now + delay)
  }
  const pitch =
    [
      355, 270, 400, 225, 196, 380, 247, 255, 415, 215, 185, 218, 174, 235, 285,
      260, 202, 490,
    ][id] ?? 350
  if (action === 'horn') {
    const base = heavy ? 240 : id === 17 ? 460 : 365
    note(base, base * 0.98, 0.42, 0, 0.11)
    note(base * 1.25, base * 1.22, 0.38, 0.015, 0.08)
  } else if (action === 'start' && energyOf(id) === 'fuel') {
    const base = heavy ? 64 : 98
    rustle(410, 0.26)
    for (const harmonic of [1, 2, 3]) {
      note(base * harmonic, base * harmonic * 1.9, 0.55, 0, 0.13 / harmonic)
      note(base * harmonic * 1.9, base * harmonic, 0.7, 0.23, 0.09 / harmonic)
    }
  } else if (action === 'work' && [1, 2, 8].includes(id)) {
    const low = id === 1 ? 390 : id === 2 ? 520 : 460
    for (const delay of [0, 0.5]) {
      note(low, low * 1.55, 0.32, delay)
      note(low * 1.55, low, 0.32, delay + 0.25)
    }
  } else if (action === 'start') {
    note(235, 630, 0.52, 0, 0.044)
    note(540, 810, 0.32, 0.18, 0.026)
  } else if (action === 'ship') {
    for (const delay of [0, 0.68]) {
      note(152, 142, 0.62, delay, 0.11)
      note(226, 217, 0.59, delay, 0.055)
    }
  } else if (action === 'machine' && id === 1) {
    rustle(850, 0.52)
    note(105, 230, 0.5)
    note(198, 92, 0.16, 0.5)
  } else if (action === 'machine' && id === 16) {
    note(105, 148, 0.45)
    rustle(580, 0.36)
    for (const delay of [0.37, 0.49]) note(178, 66, 0.12, delay)
  } else if (action === 'water' || (id === 15 && action === 'work')) {
    rustle(2500, 0.4)
    note(510, 1140, 0.13, 0.06, 0.035)
  } else if (id === 2 || id === 19 || id === 20) {
    // Latch release, hinge and a soft stop.
    rustle(1600, 0.1)
    note(170, 90, 0.13)
    note(350, 190, 0.39, 0.1, 0.035)
    rustle(360, 0.22, 0.5)
    note(150, 64, 0.18, 0.51)
  } else if (id === 18) {
    note(162, 380, 0.7)
    rustle(880, 0.65)
    for (const delay of [0.5, 0.64]) note(420, 190, 0.12, delay)
  } else if ([6, 14].includes(id)) {
    rustle(1450, 0.48)
    note(245, 94, 0.21, 0.35)
  } else if ([7, 11, 13, 16].includes(id)) {
    note(pitch * 0.7, pitch * 2, 0.64)
    rustle(720, 0.5)
    rustle(350, 0.28, 0.52)
    note(162, 69, 0.24, 0.53, 0.12)
  } else if ([4, 9, 10, 12].includes(id)) {
    for (let i = 0; i < 5; i++)
      note(pitch * 0.7, pitch * 0.42, 0.21, i * 0.11, 0.095)
    rustle(540, 0.75)
  } else note(pitch * 0.45, pitch * 1.15, 0.68)
}
