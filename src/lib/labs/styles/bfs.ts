import { makeGrid } from '../geometry'
import type { Style } from '../types'

const C = 40
const SPEED = 25 // cells per second
const TRAIL = 12 // cells behind the frontier before a cell has fully faded

export function bfsDistances(open: Set<string>, start: string) {
  const dist = new Map<string, number>()
  if (!open.has(start)) return dist
  dist.set(start, 0)
  const queue = [start]
  for (let h = 0; h < queue.length; h++) {
    const [i, j] = queue[h].split(',').map(Number)
    const d = dist.get(queue[h])! + 1
    for (const k of [
      `${i + 1},${j}`,
      `${i - 1},${j}`,
      `${i},${j + 1}`,
      `${i},${j - 1}`,
    ])
      if (open.has(k) && !dist.has(k)) {
        dist.set(k, d)
        queue.push(k)
      }
  }
  return dist
}

export const bfs: Style = {
  id: 'bfs',
  name: 'BFS wavefront',
  caption:
    'Breadth-first search spreading through each letter, from your cursor.',
  accent: 'amber',
  create({ rng }) {
    const grid = makeGrid(C)
    const open = new Set<string>()
    for (let j = 0; j < grid.rows; j++)
      for (let i = 0; i < grid.cols; i++)
        if (grid.mask[j * grid.cols + i] && rng() > 0.08) open.add(`${i},${j}`)

    // Each connected region gets its own search
    const regions: string[][] = []
    const assigned = new Set<string>()
    for (const k of open)
      if (!assigned.has(k)) {
        const region = [...bfsDistances(open, k).keys()]
        region.forEach((r) => assigned.add(r))
        regions.push(region)
      }

    let dist = new Map<string, number>()
    let longest = 0
    let radius = Infinity
    const cells = [...open].map(
      (k) => k.split(',').map(Number) as [number, number],
    )

    return {
      update(dt, _t, pointer) {
        radius += dt * SPEED
        if (radius < longest + TRAIL) return
        const here =
          pointer && `${Math.floor(pointer.x / C)},${Math.floor(pointer.y / C)}`
        dist = new Map()
        for (const region of regions) {
          const start =
            here && region.includes(here)
              ? here
              : region[Math.floor(rng() * region.length)]
          for (const [k, d] of bfsDistances(open, start)) dist.set(k, d)
        }
        longest = Math.max(0, ...dist.values())
        radius = 0
      },

      draw(ctx, colours) {
        ctx.beginPath()
        for (const [i, j] of cells) ctx.rect(i * C + 3, j * C + 3, C - 6, C - 6)
        ctx.fillStyle = colours.faint
        ctx.fill()

        const levels = 6
        for (let level = 0; level <= levels; level++) {
          ctx.beginPath()
          for (const [i, j] of cells) {
            const d = dist.get(`${i},${j}`)
            if (d === undefined || d > radius) continue
            const behind = radius - d
            const bucket =
              behind < 1
                ? levels
                : Math.max(0, Math.floor((1 - behind / TRAIL) * (levels - 1)))
            if (bucket === level) ctx.rect(i * C + 3, j * C + 3, C - 6, C - 6)
          }
          if (level === levels) {
            ctx.fillStyle = colours.accent
            ctx.globalAlpha = 1
          } else {
            ctx.fillStyle = colours.base
            ctx.globalAlpha = 0.2 + (0.8 * level) / (levels - 1)
          }
          ctx.fill()
        }
        ctx.globalAlpha = 1
      },
    }
  },
}
