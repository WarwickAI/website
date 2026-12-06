import { describe, expect, it } from 'vitest'
import {
  clampDt,
  createRotation,
  FIXED_POINTER,
  ghostPointer,
  shouldAutoAdvance,
} from './control'
import { H, inside, rng, W } from './glyph'

const ids = ['a', 'b', 'c', 'd', 'e']

describe('createRotation', () => {
  it('walks every style once before repeating', () => {
    const r = createRotation(ids, rng('x'))
    const start = r.current()
    const seen = [start]
    for (let i = 0; i < ids.length - 1; i++) seen.push(r.next())
    expect([...seen].sort()).toEqual(ids)
    expect(r.next()).toBe(start)
    const here = r.current()
    r.next()
    expect(r.prev()).toBe(here)
  })

  it('shuffles the same way for the same seed', () => {
    const a = createRotation(ids, rng('x'))
    const b = createRotation(ids, rng('x'))
    for (let i = 0; i < 6; i++) expect(b.next()).toBe(a.next())
  })

  it('starts on a pinned style', () => {
    expect(createRotation(ids, rng('x'), 'c').current()).toBe('c')
  })

  it('peeks at neighbours without moving', () => {
    const r = createRotation(ids, rng('x'))
    const start = r.current()
    const after = r.peek(1)
    const before = r.peek(-1)
    expect(r.current()).toBe(start)
    expect(r.next()).toBe(after)
    r.prev()
    expect(r.prev()).toBe(before)
  })

  it('ignores an unknown pinned style', () => {
    expect(ids).toContain(createRotation(ids, rng('x'), 'nope').current())
  })
})

describe('shouldAutoAdvance', () => {
  const base = {
    shownFor: 7_000, // ms the style has actually been animating on screen
    idleFor: 3_000, // ms since the pointer last moved
    paused: false,
    pinned: false,
    reducedMotion: false,
  }

  it('only auto-advances when the style has shown long enough and the pointer is still', () => {
    expect(shouldAutoAdvance(base)).toBe(true)
    expect(shouldAutoAdvance({ ...base, shownFor: 6_999 })).toBe(false)
    expect(shouldAutoAdvance({ ...base, idleFor: 2_999 })).toBe(false)
    for (const flag of ['paused', 'pinned', 'reducedMotion'] as const)
      expect(shouldAutoAdvance({ ...base, [flag]: true })).toBe(false)
  })
})

describe('clampDt', () => {
  it('clamps long gaps between frames', () => {
    expect(clampDt(30)).toBe(0.05)
    expect(clampDt(-1)).toBe(0)
    expect(clampDt(0.016)).toBe(0.016)
  })
})

describe('pointers', () => {
  it('wanders the ghost cursor smoothly inside the logo box', () => {
    let last = ghostPointer(0)
    for (let t = 1 / 60; t < 600; t += 1 / 60) {
      const p = ghostPointer(t)
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(W)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(H)
      expect(Math.hypot(p.x - last.x, p.y - last.y)).toBeLessThan(100)
      last = p
    }
  })

  it('keeps the fixed pointer inside the letters', () => {
    expect(inside(FIXED_POINTER.x, FIXED_POINTER.y)).toBe(true)
  })
})
