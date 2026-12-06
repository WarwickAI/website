import { describe, expect, it } from 'vitest'
import {
  fitToWidth,
  H,
  inside,
  noise,
  PAD,
  polygons,
  rng,
  toLogo,
} from './glyph'

describe('the WAI glyph', () => {
  it('parses the five shapes of the logo', () => {
    expect(polygons).toHaveLength(5)
  })

  it('knows which points are inside the letters', () => {
    expect(inside(160, 100)).toBe(true) // W's left stroke
    expect(inside(3800, 100)).toBe(true) // dot of the i
    expect(inside(2000, 100)).toBe(false) // gap between W and /
    expect(inside(3000, 900)).toBe(false) // inside A's counter
  })
})

describe('rng', () => {
  it('gives the same numbers for the same seed', () => {
    const a = rng('a')
    const b = rng('a')
    const first = Array.from({ length: 5 }, a)
    expect(Array.from({ length: 5 }, b)).toEqual(first)
    expect(Array.from({ length: 5 }, rng('b'))).not.toEqual(first)
    for (const n of first) {
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThan(1)
    }
  })
})

describe('noise', () => {
  it('makes smooth, repeatable noise', () => {
    const n1 = noise(rng('n'), 300)
    const n2 = noise(rng('n'), 300)
    for (let i = 0; i < 100; i++) {
      const x = i * 37.3
      const y = i * 11.9
      const v = n1(x, y)
      expect(n2(x, y)).toBe(v)
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThanOrEqual(1)
      expect(Math.abs(n1(x + 1, y) - v)).toBeLessThan(0.05)
    }
  })

  // Styles feed time into noise, so a long visit reaches ever more lattice points
  it('keeps nothing per lattice point, so long visits never grow it', () => {
    let draws = 0
    const random = rng('n')
    const n = noise(() => (draws++, random()), 300)
    const later = noise(rng('n'), 300)
    const after = draws
    for (let i = 0; i < 1000; i++) n(i * 300, 0)
    expect(draws).toBe(after)
    expect(later(299_700, 0)).toBe(n(299_700, 0)) // order-free
  })
})

describe('canvas mapping', () => {
  it('maps canvas pixels to logo units and back at any width', () => {
    for (const width of [320, 740, 1200]) {
      const { scale, height } = fitToWidth(width)
      expect(height).toBeCloseTo((H + 2 * PAD) * scale)
      const p = toLogo(scale * (2700 + PAD), scale * (900 + PAD), scale)
      expect(p.x).toBeCloseTo(2700)
      expect(p.y).toBeCloseTo(900)
    }
  })
})
