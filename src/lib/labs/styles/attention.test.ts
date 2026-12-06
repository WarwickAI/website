import { describe, expect, it } from 'vitest'
import { rng } from '../glyph'
import { attentionWeights } from './attention'

const random = rng('keys')
const keys = Array.from({ length: 100 }, () => ({
  x: random() * 1000,
  y: random() * 1000,
}))
const query = { x: 500, y: 500 }

describe('attentionWeights', () => {
  it('gives weights that sum to one', () => {
    const total = attentionWeights(query, keys, 24, 200).reduce(
      (s, w) => s + w.weight,
      0,
    )
    expect(Math.abs(total - 1)).toBeLessThan(1e-9)
  })

  it('weights the nearest key highest', () => {
    const nearest = keys.reduce(
      (best, k, i) =>
        Math.hypot(k.x - 500, k.y - 500) <
        Math.hypot(keys[best].x - 500, keys[best].y - 500)
          ? i
          : best,
      0,
    )
    const result = attentionWeights(query, keys, 24, 200)
    expect(result[0].index).toBe(nearest)
    for (let i = 1; i < result.length; i++)
      expect(result[i].weight).toBeLessThanOrEqual(result[i - 1].weight)
  })

  it('returns at most k keys', () => {
    expect(attentionWeights(query, keys, 24, 200)).toHaveLength(24)
    expect(attentionWeights(query, keys.slice(0, 5), 24, 200)).toHaveLength(5)
  })
})
