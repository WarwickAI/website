import { samplePoints } from '../geometry'
import { inside, noise } from '../glyph'
import type { Pointer, Style } from '../types'

const CLUSTERS = 5 // one per accent colour
const POINTS = 1300
const PULL = 0.18 // how far points lean towards their cluster's centre…
const LEAN = 80 // …up to this many units

export const clusters: Style = {
  id: 'clusters',
  name: 'Embedding clusters',
  caption:
    'A t-SNE style scatter of embeddings. Drag a cluster around with you.',
  accent: 'blue',
  create({ rng }) {
    const homes = samplePoints(POINTS, rng)
    const sizes = homes.map(() => 10 + rng() * 8)
    const anchors = samplePoints(CLUSTERS, rng)
    const centres = anchors.map((a) => ({ ...a }))
    const at = homes.map((h) => ({ ...h }))
    const owner = new Uint8Array(POINTS)
    const n = noise(rng, 300)

    return {
      update(dt, t, p) {
        // Centres drift; the one nearest the cursor follows it
        let nearest = -1
        let best = Infinity
        centres.forEach((c, k) => {
          const d = p ? Math.hypot(c.x - p.x, c.y - p.y) : Infinity
          if (d < best) [nearest, best] = [k, d]
        })
        const ease = Math.min(1, dt * 3)
        centres.forEach((c, k) => {
          const target: Pointer =
            k === nearest && p
              ? p
              : {
                  x: anchors[k].x + (n(t * 20, k * 500) - 0.5) * 300,
                  y: anchors[k].y + (n(k * 500, t * 20) - 0.5) * 200,
                }
          c.x += (target.x - c.x) * ease
          c.y += (target.y - c.y) * ease
        })
        homes.forEach((h, i) => {
          let k = 0
          let d = Infinity
          centres.forEach((c, j) => {
            const dj = (c.x - h.x) ** 2 + (c.y - h.y) ** 2
            if (dj < d) [k, d] = [j, dj]
          })
          owner[i] = k
          // Lean towards the centre, but never far enough to leave the stroke
          const dx = centres[k].x - h.x
          const dy = centres[k].y - h.y
          const lean = Math.min(PULL, LEAN / (Math.hypot(dx, dy) || 1))
          const x = h.x + dx * lean + (n(h.x + t * 50, h.y) - 0.5) * 40
          const y = h.y + dy * lean + (n(h.x, h.y + t * 50) - 0.5) * 40
          if (inside(x, y)) at[i] = { x, y }
        })
      },

      draw(ctx, colours) {
        ctx.globalAlpha = 0.75
        for (let k = 0; k < CLUSTERS; k++) {
          ctx.beginPath()
          at.forEach(({ x, y }, i) => {
            if (owner[i] !== k) return
            ctx.moveTo(x + sizes[i], y)
            ctx.arc(x, y, sizes[i], 0, Math.PI * 2)
          })
          ctx.fillStyle = colours.accents[k]
          ctx.fill()
        }
        ctx.globalAlpha = 1
      },
    }
  },
}
