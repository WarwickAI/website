import { describe, expect, it } from 'vitest'
import { coloursFor, contrast, palettes } from './palette'

describe('palette', () => {
  it('measures contrast like WCAG', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21)
    expect(contrast('#6D60C1', '#ffffff')).toBeCloseTo(5.13, 1)
  })

  it('keeps the base and every accent readable on its background', () => {
    for (const theme of ['light', 'dark'] as const) {
      const p = palettes[theme]
      expect(contrast(p.base, p.background)).toBeGreaterThanOrEqual(3)
      for (const c of Object.values(p.accents))
        expect(contrast(c, p.background)).toBeGreaterThanOrEqual(3)
    }
  })

  it('uses the WAI purples', () => {
    expect(palettes.light.base).toBe('#6D60C1')
    expect(palettes.dark.base).toBe('#8F84D6')
    expect(palettes.light.background).toBe('#ffffff')
    expect(palettes.dark.background).toBe('#0a0a0a')
  })

  it('gives each style its own accent plus the full set', () => {
    const c = coloursFor('dark', 'teal')
    expect(c.accent).toBe(palettes.dark.accents.teal)
    expect(c.accents).toHaveLength(5)
    expect(c.shades).toHaveLength(5)
    expect(c.base).toBe('#8F84D6')
  })
})
