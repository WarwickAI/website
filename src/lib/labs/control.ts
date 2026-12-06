import { H, W } from './glyph'
import type { Pointer } from './types'

export const SHOW_MS = 7000
export const IDLE_MS = 3000
export const TRANSITION_MS = 1200
export const MAX_DT = 0.05

export function createRotation(
  ids: string[],
  random: () => number,
  start?: string | null,
) {
  const order = [...ids]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  let index = start && order.includes(start) ? order.indexOf(start) : 0
  const at = (by: number) => (index + by + order.length) % order.length
  const step = (by: number) => order[(index = at(by))]
  return {
    current: () => order[index],
    peek: (by: number) => order[at(by)],
    next: () => step(1),
    prev: () => step(-1),
  }
}

// shownFor counts only time the style was animating on screen, so a pause,
// a hidden tab or scrolling away never uses up its turn
export function shouldAutoAdvance(s: {
  shownFor: number
  idleFor: number
  paused: boolean
  pinned: boolean
  reducedMotion: boolean
}) {
  if (s.paused || s.pinned || s.reducedMotion) return false
  return s.shownFor >= SHOW_MS && s.idleFor >= IDLE_MS
}

export const clampDt = (seconds: number) =>
  Math.min(Math.max(seconds, 0), MAX_DT)

// A slow Lissajous wander over the logo, for when nobody is pointing
export function ghostPointer(t: number): Pointer {
  return {
    x: W / 2 + (W / 2) * 0.85 * Math.sin(2 * Math.PI * 0.045 * t),
    y: H / 2 + (H / 2) * 0.8 * Math.sin(2 * Math.PI * 0.07 * t + 1),
  }
}

// Inside A's left leg
export const FIXED_POINTER: Pointer = { x: 2700, y: 900 }
