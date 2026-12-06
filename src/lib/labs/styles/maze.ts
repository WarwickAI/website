import { H, inside, W } from '../glyph'
import type { Style } from '../types'

export interface Maze {
  cell: number
  links: Map<string, string[]>
  goalOf: Map<string, string>
}

const NEIGHBOURS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

// Depth-first search carves one tree per connected region of the letters
export function buildMaze(cell: number, random: () => number): Maze {
  const links = new Map<string, string[]>()
  for (let j = 0; j * cell < H; j++)
    for (let i = 0; i * cell < W; i++)
      if (inside((i + 0.5) * cell, (j + 0.5) * cell)) links.set(`${i},${j}`, [])

  const goalOf = new Map<string, string>()
  const seen = new Set<string>()
  for (const start of links.keys()) {
    if (seen.has(start)) continue
    seen.add(start)
    const region = [start]
    const stack = [start]
    while (stack.length) {
      const [i, j] = stack.at(-1)!.split(',').map(Number)
      const open = NEIGHBOURS.map(([a, b]) => `${i + a},${j + b}`).filter(
        (k) => links.has(k) && !seen.has(k),
      )
      if (!open.length) {
        stack.pop()
        continue
      }
      const next = open[Math.floor(random() * open.length)]
      const here = `${i},${j}`
      links.get(here)!.push(next)
      links.get(next)!.push(here)
      seen.add(next)
      region.push(next)
      stack.push(next)
    }
    // Keys come in row order, so a region's first cell is its top-left-most: its goal
    for (const k of region) goalOf.set(k, start)
  }
  return { cell, links, goalOf }
}

export function solve(maze: Maze, from: string): string[] {
  const goal = maze.goalOf.get(from)
  if (!goal) return []
  const parent = new Map<string, string | null>([[from, null]])
  const queue = [from]
  for (let h = 0; h < queue.length && !parent.has(goal); h++)
    for (const next of maze.links.get(queue[h])!)
      if (!parent.has(next)) {
        parent.set(next, queue[h])
        queue.push(next)
      }
  const path: string[] = []
  for (let k: string | null = goal; k; k = parent.get(k)!) path.push(k)
  return path.reverse()
}

const CELL = 56

export const maze: Style = {
  id: 'maze',
  name: 'Maze',
  caption: 'A maze carved by depth-first search, solved live from your cursor.',
  accent: 'amber',
  create({ rng }) {
    const m = buildMaze(CELL, rng)
    const centre = (key: string) => {
      const [i, j] = key.split(',').map(Number)
      return [(i + 0.5) * CELL, (j + 0.5) * CELL] as const
    }
    const passages = new Path2D()
    for (const [key, linked] of m.links)
      for (const other of linked)
        if (key < other) {
          passages.moveTo(...centre(key))
          passages.lineTo(...centre(other))
        }

    let from = ''
    let path: string[] = []
    let grown = 0

    return {
      update(dt, _t, pointer) {
        if (pointer) {
          const key = `${Math.floor(pointer.x / CELL)},${Math.floor(pointer.y / CELL)}`
          if (key !== from && m.links.has(key)) {
            // Moving within a region keeps the path; a new region regrows it
            if (m.goalOf.get(key) !== m.goalOf.get(from)) grown = 0
            from = key
            path = solve(m, key)
          }
        }
        grown += dt * 40
      },

      draw(ctx, colours) {
        ctx.lineWidth = CELL * 0.5
        ctx.lineCap = 'square'
        ctx.strokeStyle = colours.base
        ctx.stroke(passages)

        const shown = path.slice(0, Math.max(1, Math.floor(grown) + 1))
        if (!shown.length) return
        ctx.beginPath()
        ctx.moveTo(...centre(shown[0]))
        for (const key of shown.slice(1)) ctx.lineTo(...centre(key))
        if (shown.length === 1) ctx.lineTo(...centre(shown[0]))
        ctx.strokeStyle = colours.accent
        ctx.lineJoin = 'miter'
        ctx.stroke()
      },
    }
  },
}
