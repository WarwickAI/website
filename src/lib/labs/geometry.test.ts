import { describe, expect, it } from 'vitest'
import {
  delaunay,
  edgePoints,
  fillRuns,
  makeGrid,
  marchingSquares,
  samplePoints,
  softField,
  SpatialHash,
} from './geometry'
import { H, inside, rng, W } from './glyph'
import { stubContext } from './stub-canvas'

describe('samplePoints', () => {
  it('samples points inside the letters', () => {
    const points = samplePoints(200, rng('x'))
    expect(points).toHaveLength(200)
    for (const p of points) expect(inside(p.x, p.y)).toBe(true)
    expect(samplePoints(200, rng('x'))).toEqual(points)
  })
})

describe('edgePoints', () => {
  it('places points along the outline', () => {
    const points = edgePoints(150, rng('x'))
    expect(points.length).toBeGreaterThan(50)
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(W)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(H)
    }
    expect(edgePoints(150, rng('x'))).toEqual(points)
  })
})

describe('makeGrid', () => {
  it('marks grid cells inside the letters', () => {
    const grid = makeGrid(50)
    expect(grid.cols).toBe(Math.ceil(W / 50))
    expect(grid.rows).toBe(Math.ceil(H / 50))
    for (let j = 0; j < grid.rows; j++)
      for (let i = 0; i < grid.cols; i++)
        expect(grid.mask[j * grid.cols + i]).toBe(
          +inside((i + 0.5) * 50, (j + 0.5) * 50),
        )
  })
})

describe('fillRuns', () => {
  it('merges same-coloured cells in a row into one rect', () => {
    const ctx = stubContext()
    fillRuns(ctx, makeGrid(50), () => '#000')
    const rects = ctx.calls
      .filter(([name]) => name === 'fillRect')
      .map(([, args]) => args as number[])
    expect(rects.length).toBeGreaterThan(20)
    for (const [x, y, w] of rects) {
      expect(inside(x + 25, y + 25)).toBe(true)
      expect(w % 50).toBe(0)
    }
    for (let k = 1; k < rects.length; k++)
      if (rects[k][1] === rects[k - 1][1])
        expect(rects[k - 1][0] + rects[k - 1][2]).not.toBe(rects[k][0])
  })
})

describe('marchingSquares', () => {
  it('traces a contour around a single peak', () => {
    const field = Float32Array.from([0, 0, 0, 0, 1, 0, 0, 0, 0])
    const segs = marchingSquares(field, 3, 3, 10, { x: 0, y: 0 }, 0.5)
    expect(segs).toHaveLength(16) // 4 segments × 4 numbers
    for (let k = 0; k < segs.length; k += 2) {
      const dx = Math.abs(segs[k] - 10)
      const dy = Math.abs(segs[k + 1] - 10)
      expect(Math.min(dx, dy)).toBeCloseTo(0)
      expect(Math.max(dx, dy)).toBeCloseTo(5)
    }
  })
})

describe('softField', () => {
  it('makes a soft field that is high in the letters and low outside', () => {
    const soft = softField(36)
    const at = (x: number, y: number) =>
      soft.field[
        Math.round((y - soft.origin.y) / 36) * soft.cols +
          Math.round((x - soft.origin.x) / 36)
      ]
    expect(at(330, 400)).toBeGreaterThan(0.8) // deep in the W's stroke
    expect(at(2000, 100)).toBeLessThan(0.2) // between W and /
  })
})

describe('delaunay', () => {
  const square = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
    { x: 0, y: 100 },
  ]

  it('triangulates a square into two triangles', () => {
    expect(delaunay(square)).toHaveLength(2)
  })

  it('triangulates a square and its centre into four', () => {
    expect(delaunay([...square, { x: 50, y: 50 }])).toHaveLength(4)
  })

  it('leaves no point inside any triangle’s circumcircle', () => {
    const random = rng('x')
    const points = Array.from({ length: 30 }, () => ({
      x: random() * 1000,
      y: random() * 1000,
    }))
    for (const [a, b, c] of delaunay(points)) {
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
      const r = Math.hypot(a.x - ux, a.y - uy)
      for (const p of points)
        expect(Math.hypot(p.x - ux, p.y - uy)).toBeGreaterThan(r - 1e-6)
    }
  })
})

describe('SpatialHash', () => {
  const random = rng('hash')
  const points = Array.from({ length: 500 }, () => ({
    x: random() * 2000,
    y: random() * 2000,
  }))
  const hash = new SpatialHash(120)
  points.forEach((p, i) => hash.insert(i, p.x, p.y))

  it('finds every point within the radius', () => {
    for (let q = 0; q < 20; q++) {
      const x = random() * 2000
      const y = random() * 2000
      const found = new Set(hash.near(x, y, 120, []))
      points.forEach((p, i) => {
        if (Math.hypot(p.x - x, p.y - y) <= 120) expect(found.has(i)).toBe(true)
      })
    }
  })

  it('skips points far away', () => {
    const h = new SpatialHash(120)
    h.insert(0, 0, 0)
    h.insert(1, 600, 0) // 5 cells away
    expect(h.near(0, 0, 120, [])).toEqual([0])
  })

  it('starts empty again after clear', () => {
    const h = new SpatialHash(120)
    h.insert(0, 0, 0)
    h.clear()
    expect(h.near(0, 0, 120, [])).toEqual([])
  })
})
