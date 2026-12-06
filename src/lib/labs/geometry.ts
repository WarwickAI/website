import { H, inside, PAD, polygons, W } from './glyph'
import type { Ctx, Pointer } from './types'

// Points along every edge of the letters, slightly jittered
export function edgePoints(spacing: number, random: () => number): Pointer[] {
  const points: Pointer[] = []
  for (const p of polygons) {
    for (let i = 0; i < p.length; i++) {
      const [x1, y1] = p[i]
      const [x2, y2] = p[(i + 1) % p.length]
      const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / spacing)
      for (let k = 0; k < n; k++) {
        const t = (k + random() * 0.5) / n
        points.push({ x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t })
      }
    }
  }
  return points
}

export function samplePoints(count: number, random: () => number): Pointer[] {
  const points: Pointer[] = []
  for (let tries = 0; points.length < count && tries < 1e5; tries++) {
    const x = random() * W
    const y = random() * H
    if (inside(x, y)) points.push({ x, y })
  }
  return points
}

export interface Grid {
  step: number
  cols: number
  rows: number
  mask: Uint8Array // 1 where the cell's centre is inside the letters
}

export function makeGrid(step: number): Grid {
  const cols = Math.ceil(W / step)
  const rows = Math.ceil(H / step)
  const mask = new Uint8Array(cols * rows)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      mask[j * cols + i] = +inside((i + 0.5) * step, (j + 0.5) * step)
  return { step, cols, rows, mask }
}

// Fills the letters' cells, merging same-coloured runs along each row
export function fillRuns(
  ctx: Ctx,
  { step, cols, rows, mask }: Grid,
  colourAt: (x: number, y: number) => string | null,
) {
  const runs = new Map<string, number[]>()
  for (let j = 0; j < rows; j++) {
    let start = 0
    let current: string | null = null
    for (let i = 0; i <= cols; i++) {
      const colour =
        i < cols && mask[j * cols + i]
          ? colourAt((i + 0.5) * step, (j + 0.5) * step)
          : null
      if (colour === current) continue
      if (current) {
        let list = runs.get(current)
        if (!list) runs.set(current, (list = []))
        list.push(start * step, j * step, (i - start) * step)
      }
      start = i
      current = colour
    }
  }
  // Rows overlap by 1.5 device pixels so anti-aliasing leaves no hairline seams
  const overlap = 1.5 / ctx.getTransform().a
  for (const [colour, list] of runs) {
    ctx.fillStyle = colour
    for (let k = 0; k < list.length; k += 3)
      ctx.fillRect(list[k], list[k + 1], list[k + 2], step + overlap)
  }
}

export interface Field {
  field: Float32Array
  cols: number
  rows: number
  origin: Pointer
}

// The letters as a blurred 0..1 height field over the padded logo box
export function softField(cell: number): Field {
  const cols = Math.ceil((W + 2 * PAD) / cell) + 1
  const rows = Math.ceil((H + 2 * PAD) / cell) + 1
  const origin = { x: -PAD, y: -PAD }
  let field = new Float32Array(cols * rows)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      field[j * cols + i] = +inside(origin.x + i * cell, origin.y + j * cell)
  for (let pass = 0; pass < 3; pass++) {
    const next = new Float32Array(cols * rows)
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        let sum = 0
        let n = 0
        for (let dj = -2; dj <= 2; dj++)
          for (let di = -2; di <= 2; di++) {
            const a = i + di
            const b = j + dj
            if (a < 0 || b < 0 || a >= cols || b >= rows) continue
            sum += field[b * cols + a]
            n++
          }
        next[j * cols + i] = sum / n
      }
    field = next
  }
  return { field, cols, rows, origin }
}

type Edge = 'T' | 'R' | 'B' | 'L'
const CASES: Record<number, [Edge, Edge][]> = {
  1: [['L', 'B']],
  2: [['B', 'R']],
  3: [['L', 'R']],
  4: [['T', 'R']],
  5: [
    ['L', 'T'],
    ['B', 'R'],
  ],
  6: [['T', 'B']],
  7: [['L', 'T']],
  8: [['L', 'T']],
  9: [['T', 'B']],
  10: [
    ['T', 'R'],
    ['L', 'B'],
  ],
  11: [['T', 'R']],
  12: [['L', 'R']],
  13: [['B', 'R']],
  14: [['L', 'B']],
}

// Contour line segments at one level, as flat [x1, y1, x2, y2, ...]
export function marchingSquares(
  field: Float32Array,
  cols: number,
  rows: number,
  cell: number,
  origin: Pointer,
  level: number,
): number[] {
  const out: number[] = []
  const t = (p: number, q: number) => (level - p) / (q - p)
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < cols - 1; i++) {
      const a = field[j * cols + i]
      const b = field[j * cols + i + 1]
      const c = field[(j + 1) * cols + i + 1]
      const e = field[(j + 1) * cols + i]
      const index =
        (+(a > level) << 3) |
        (+(b > level) << 2) |
        (+(c > level) << 1) |
        +(e > level)
      const segments = CASES[index]
      if (!segments) continue
      const x = origin.x + i * cell
      const y = origin.y + j * cell
      const at = {
        T: [x + cell * t(a, b), y],
        R: [x + cell, y + cell * t(b, c)],
        B: [x + cell * t(e, c), y + cell],
        L: [x, y + cell * t(a, e)],
      }
      for (const [p, q] of segments) out.push(...at[p], ...at[q])
    }
  return out
}

// Bowyer–Watson; returns triangles of the input points themselves
export function delaunay(points: Pointer[]): [Pointer, Pointer, Pointer][] {
  const n = points.length
  const all = [
    ...points,
    { x: -1e5, y: -1e5 },
    { x: 1e5, y: -1e5 },
    { x: 0, y: 1e5 },
  ]
  const circle = ([i, j, k]: number[]) => {
    const [a, b, c] = [all[i], all[j], all[k]]
    const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
    const ux =
      ((a.x ** 2 + a.y ** 2) * (b.y - c.y) +
        (b.x ** 2 + b.y ** 2) * (c.y - a.y) +
        (c.x ** 2 + c.y ** 2) * (a.y - b.y)) /
      d
    const uy =
      ((a.x ** 2 + a.y ** 2) * (c.x - b.x) +
        (b.x ** 2 + b.y ** 2) * (a.x - c.x) +
        (c.x ** 2 + c.y ** 2) * (b.x - a.x)) /
      d
    return [ux, uy, (a.x - ux) ** 2 + (a.y - uy) ** 2]
  }
  let tris = [[n, n + 1, n + 2]]
  let circles = tris.map(circle)
  for (let p = 0; p < n; p++) {
    const { x, y } = all[p]
    const keep: number[][] = []
    const keepCircles: number[][] = []
    const edges = new Map<string, [number, number] | null>()
    tris.forEach((t, k) => {
      const [ux, uy, r2] = circles[k]
      if ((x - ux) ** 2 + (y - uy) ** 2 < r2) {
        for (const [a, b] of [
          [t[0], t[1]],
          [t[1], t[2]],
          [t[2], t[0]],
        ]) {
          const key = a < b ? `${a},${b}` : `${b},${a}`
          edges.set(key, edges.has(key) ? null : [a, b])
        }
      } else {
        keep.push(t)
        keepCircles.push(circles[k])
      }
    })
    tris = keep
    circles = keepCircles
    for (const edge of edges.values())
      if (edge) {
        const t = [edge[0], edge[1], p]
        tris.push(t)
        circles.push(circle(t))
      }
  }
  return tris
    .filter((t) => t.every((v) => v < n))
    .map(([i, j, k]) => [points[i], points[j], points[k]])
}

// Buckets points into square cells, so neighbour searches only look nearby
export class SpatialHash {
  private cells = new Map<number, number[]>()
  constructor(private size: number) {}

  private key(i: number, j: number) {
    return (i + 10_000) * 100_000 + (j + 10_000)
  }

  clear() {
    this.cells.clear()
  }

  insert(index: number, x: number, y: number) {
    const k = this.key(Math.floor(x / this.size), Math.floor(y / this.size))
    let bucket = this.cells.get(k)
    if (!bucket) this.cells.set(k, (bucket = []))
    bucket.push(index)
  }

  // Candidates from every cell the radius touches: a superset of the true neighbours
  near(x: number, y: number, r: number, out: number[]): number[] {
    out.length = 0
    const s = this.size
    for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++)
      for (let j = Math.floor((y - r) / s); j <= Math.floor((y + r) / s); j++) {
        const bucket = this.cells.get(this.key(i, j))
        if (bucket) out.push(...bucket)
      }
    return out
  }
}
