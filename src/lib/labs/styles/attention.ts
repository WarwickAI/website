import { samplePoints } from '../geometry'
import { inside, noise } from '../glyph'
import type { Pointer, Style } from '../types'

const POINTS = 600
const K = 40
const TEMPERATURE = 300

// The k keys nearest the query, weighted by a softmax over −distance / temperature
export function attentionWeights(
  query: Pointer,
  keys: Pointer[],
  k: number,
  temperature: number,
) {
  const scored = keys
    .map((key, index) => ({
      index,
      score: -Math.hypot(key.x - query.x, key.y - query.y) / temperature,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k)
  const top = scored[0]?.score ?? 0
  const exps = scored.map((s) => Math.exp(s.score - top))
  const total = exps.reduce((a, b) => a + b, 0)
  return scored.map((s, i) => ({ index: s.index, weight: exps[i] / total }))
}

export const attention: Style = {
  id: 'attention',
  name: 'Attention',
  caption:
    'Your cursor is the query; the letters are keys. See where it attends.',
  accent: 'pink',
  create({ rng }) {
    const homes = samplePoints(POINTS, rng)
    const at = homes.map((h) => ({ ...h }))
    const n = noise(rng, 400)
    let query: Pointer | null = null
    let weights: { index: number; weight: number }[] = []

    return {
      update(_dt, t, p) {
        homes.forEach((h, i) => {
          const x = h.x + (n(h.x + t * 30, h.y) - 0.5) * 40
          const y = h.y + (n(h.x, h.y + t * 30) - 0.5) * 40
          if (inside(x, y)) at[i] = { x, y }
        })
        query = p
        weights = p ? attentionWeights(p, at, K, TEMPERATURE) : []
      },

      draw(ctx, colours) {
        const weightOf = new Map(weights.map((w) => [w.index, w.weight]))
        if (query)
          for (const { index, weight } of weights) {
            ctx.beginPath()
            ctx.moveTo(query.x, query.y)
            ctx.lineTo(at[index].x, at[index].y)
            ctx.globalAlpha = Math.min(1, weight * K)
            ctx.strokeStyle = colours.accent
            ctx.lineWidth = 6
            ctx.stroke()
          }
        ctx.globalAlpha = 1
        for (const attended of [false, true]) {
          ctx.beginPath()
          at.forEach(({ x, y }, i) => {
            const w = weightOf.get(i)
            if ((w !== undefined) !== attended) return
            const r = 12 * (1 + 0.6 * (w ?? 0) * K)
            ctx.moveTo(x + r, y)
            ctx.arc(x, y, r, 0, Math.PI * 2)
          })
          ctx.fillStyle = attended ? colours.accent : colours.base
          ctx.fill()
        }
        if (!query) return
        ctx.beginPath()
        ctx.arc(query.x, query.y, 22, 0, Math.PI * 2)
        ctx.fillStyle = colours.accent
        ctx.fill()
      },
    }
  },
}
