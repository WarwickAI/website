import { fillRuns, makeGrid, samplePoints } from '../geometry'
import type { Pointer, Style } from '../types'

const K = 36
const STEP = 0.25 // seconds per Lloyd iteration
const RESEED = 6 // seconds before re-seeding a third of the centroids

export const kmeans: Style = {
  id: 'kmeans',
  name: 'k-means',
  caption:
    'k-means clustering. Your cursor is an extra centroid stealing points.',
  accent: 'pink',
  create({ rng }) {
    const grid = makeGrid(18)
    const cells: Pointer[] = []
    for (let j = 0; j < grid.rows; j++)
      for (let i = 0; i < grid.cols; i++)
        if (grid.mask[j * grid.cols + i])
          cells.push({ x: (i + 0.5) * grid.step, y: (j + 0.5) * grid.step })

    const centroids = samplePoints(K, rng)
    let targets = centroids.map((c) => ({ ...c }))
    let pointer: Pointer | null = null
    let clock = 0
    let sinceReseed = 0

    const nearest = (x: number, y: number) => {
      let best = 0
      let bestD = Infinity
      for (let k = 0; k < K; k++) {
        const d = (centroids[k].x - x) ** 2 + (centroids[k].y - y) ** 2
        if (d < bestD) [best, bestD] = [k, d]
      }
      if (pointer && (pointer.x - x) ** 2 + (pointer.y - y) ** 2 < bestD)
        return K
      return best
    }

    function lloyd() {
      const sums = Array.from({ length: K }, () => ({ x: 0, y: 0, n: 0 }))
      for (const c of cells) {
        const k = nearest(c.x, c.y)
        if (k === K) continue
        sums[k].x += c.x
        sums[k].y += c.y
        sums[k].n++
      }
      const next = sums.map((s, k) =>
        s.n ? { x: s.x / s.n, y: s.y / s.n } : targets[k],
      )
      const moved = Math.max(
        ...next.map((n, k) =>
          Math.hypot(n.x - targets[k].x, n.y - targets[k].y),
        ),
      )
      targets = next
      if (moved < 1 || sinceReseed > RESEED) {
        sinceReseed = 0
        for (const p of samplePoints(K / 3, rng)) {
          const k = Math.floor(rng() * K)
          centroids[k] = { ...p }
          targets[k] = { ...p }
        }
      }
    }

    return {
      update(dt, _t, p) {
        pointer = p
        clock += dt
        sinceReseed += dt
        if (clock >= STEP) {
          clock = 0
          lloyd()
        }
        const ease = Math.min(1, dt * 6)
        centroids.forEach((c, k) => {
          c.x += (targets[k].x - c.x) * ease
          c.y += (targets[k].y - c.y) * ease
        })
      },

      draw(ctx, colours) {
        fillRuns(ctx, grid, (x, y) => {
          const k = nearest(x, y)
          return k === K
            ? colours.accent
            : colours.shades[k % colours.shades.length]
        })
        ctx.beginPath()
        for (const c of centroids) {
          ctx.moveTo(c.x + 16, c.y)
          ctx.arc(c.x, c.y, 16, 0, Math.PI * 2)
        }
        ctx.strokeStyle = colours.background
        ctx.lineWidth = 7
        ctx.stroke()
      },
    }
  },
}
