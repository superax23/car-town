import { fleet } from './fleet'
import { storage, hasSeenVehicle } from './progress'

export type Speak = (
  text: string,
  language?: string,
  unavailable?: () => void,
) => void

export function englishEnabled() {
  return storage.getItem('vehicleLanguage') === 'en'
}

// Short action words are optional. Never queue them behind an instruction.
export function describe(say: Speak, word: string) {
  const speech = window.speechSynthesis
  if (englishEnabled() && !speech?.speaking && !speech?.pending)
    say(word, 'en-US')
}

const pairKey = 'car-town:v1:english:pair'
const reviewKey = 'car-town:v1:english:review'
export function rememberWord(id: number, independent: boolean) {
  const key = reviewKey + ':' + id
  storage.setItem(key, independent ? 'solo' : 'review')
}

// Keep two familiar pictures for the local day. On a later day keep one
// and change at most one, without requiring daily visits or a streak.
export function listeningSet(shuffled: number[]) {
  const today = new Date().toDateString()
  const [day, first, second] = (storage.getItem(pairKey) ?? '').split('|')
  const pair = [Number(first), Number(second)]
  const known = shuffled.filter(hasSeenVehicle)
  const review = known.filter(
    (id) => storage.getItem(reviewKey + ':' + id) === 'review',
  )
  const vehicle = storage.getItem('vehicle')
  const selected = fleet.findIndex((car) => car.name === vehicle)
  if (
    !first ||
    !second ||
    pair[0] === pair[1] ||
    !pair.every((id) => shuffled.includes(id))
  ) {
    const start = selected >= 0 ? selected : 0
    pair[0] = start
    pair[1] = known.find((id) => id !== start) ?? (start === 6 ? 0 : 6)
  } else if (day !== today) {
    const independent = pair.map(
      (id) => storage.getItem(reviewKey + ':' + id) === 'solo',
    )
    const next = [...review, ...shuffled].find((id) => !pair.includes(id))
    if (next !== undefined && independent.some(Boolean)) {
      // When both were recognized, keep the newer one first for the next review.
      if (independent.every(Boolean)) pair[0] = pair[1]
      pair[independent[1] ? 1 : 0] = next
    }
  }
  const record = [today, ...pair].join('|')
  if (storage.getItem(pairKey) !== record) storage.setItem(pairKey, record)
  const extra = [...review, ...shuffled].find((id) => !pair.includes(id))!
  return [...pair, extra]
}
