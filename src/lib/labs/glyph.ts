import logo from '../../../public/static/logo.svg?raw'
import type { Pointer } from './types'

export const W = 4627
export const H = 1455
export const PAD = 120

const pathData = logo.match(/ d="([^"]+)"/)![1]

// Curve control points become vertices too; the two curves are tiny
export const polygons: [number, number][][] = pathData
  .split('M')
  .slice(1)
  .map((path) => {
    const n = path.replace(/[LCZ]/g, ' ').trim().split(/\s+/).map(Number)
    const points: [number, number][] = []
    for (let i = 0; i + 1 < n.length; i += 2) points.push([n[i], n[i + 1]])
    return points
  })

function inPolygon(x: number, y: number, p: [number, number][]) {
  let c = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i]
    const [xj, yj] = p[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}

export const inside = (x: number, y: number) =>
  polygons.some((p) => inPolygon(x, y, p))

// FNV-1a into mulberry32: the same seed always gives the same numbers
export function rng(seed: string): () => number {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Smooth value noise in 0..1; lattice values are hashed, not stored, so
// noise fed with time never grows
export function noise(random: () => number, cell: number) {
  const seed = Math.floor(random() * 4294967296)
  const at = (i: number, j: number) => {
    let h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ seed
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const ease = (t: number) => t * t * (3 - 2 * t)
  return (x: number, y: number) => {
    const fx = x / cell
    const fy = y / cell
    const i = Math.floor(fx)
    const j = Math.floor(fy)
    const u = ease(fx - i)
    const w = ease(fy - j)
    const a = at(i, j)
    const b = at(i + 1, j)
    const c = at(i, j + 1)
    const d = at(i + 1, j + 1)
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w
  }
}

export function fitToWidth(cssWidth: number) {
  const scale = cssWidth / (W + 2 * PAD)
  return { scale, height: (H + 2 * PAD) * scale }
}

export const toLogo = (px: number, py: number, scale: number): Pointer => ({
  x: px / scale - PAD,
  y: py / scale - PAD,
})

// The letters as a canvas path, for filling and clipping (fill with 'evenodd')
let path: Path2D | undefined
export const glyphPath = () => (path ??= new Path2D(pathData))
