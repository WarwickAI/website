import { samplePoints, SpatialHash } from '../geometry'
import { glyphPath, inside } from '../glyph'
import type { Pointer, Style } from '../types'

const BOIDS = 400
const SEPARATE = 60
const SEE = 120
const MIN = 180
const MAX = 320
const AHEAD = 40
const FEAR = 350

interface Boid {
  x: number
  y: number
  vx: number
  vy: number
}

export const flocking: Style = {
  id: 'flocking',
  name: 'Flocking',
  caption:
    'A flock that stays inside the letters. Your cursor is the predator.',
  accent: 'coral',
  create({ rng }) {
    const boids: Boid[] = samplePoints(BOIDS, rng).map(({ x, y }) => {
      const a = rng() * Math.PI * 2
      return { x, y, vx: Math.cos(a) * 250, vy: Math.sin(a) * 250 }
    })
    const hash = new SpatialHash(SEE)
    const near: number[] = []
    let pointer: Pointer | null = null

    // Rotate (vx, vy) until a point just ahead is inside the letters
    const turnInside = (b: Boid) => {
      const speed = Math.hypot(b.vx, b.vy) || 1
      for (const turn of [0, 0.4, -0.4, 0.9, -0.9, 1.6, -1.6, Math.PI]) {
        const a = Math.atan2(b.vy, b.vx) + turn
        if (inside(b.x + Math.cos(a) * AHEAD, b.y + Math.sin(a) * AHEAD)) {
          b.vx = Math.cos(a) * speed
          b.vy = Math.sin(a) * speed
          return
        }
      }
    }

    return {
      update(dt, _t, p) {
        pointer = p
        hash.clear()
        boids.forEach((b, i) => hash.insert(i, b.x, b.y))
        for (const b of boids) {
          let ax = 0
          let ay = 0
          let cx = 0
          let cy = 0
          let vx = 0
          let vy = 0
          let seen = 0
          for (const j of hash.near(b.x, b.y, SEE, near)) {
            const o = boids[j]
            if (o === b) continue
            const d = Math.hypot(o.x - b.x, o.y - b.y)
            if (d > SEE) continue
            seen++
            cx += o.x
            cy += o.y
            vx += o.vx
            vy += o.vy
            if (d < SEPARATE && d > 0) {
              ax -= ((o.x - b.x) / d) * (SEPARATE - d) * 6
              ay -= ((o.y - b.y) / d) * (SEPARATE - d) * 6
            }
          }
          if (seen) {
            ax += (cx / seen - b.x) * 0.8 + (vx / seen - b.vx) * 1.0
            ay += (cy / seen - b.y) * 0.8 + (vy / seen - b.vy) * 1.0
          }
          if (p) {
            const d = Math.hypot(b.x - p.x, b.y - p.y) || 1
            if (d < FEAR) {
              ax += ((b.x - p.x) / d) * (1 - d / FEAR) * 2000
              ay += ((b.y - p.y) / d) * (1 - d / FEAR) * 2000
            }
          }
          b.vx += ax * dt
          b.vy += ay * dt
          const speed = Math.hypot(b.vx, b.vy) || 1
          const clamped = Math.min(Math.max(speed, MIN), MAX)
          b.vx *= clamped / speed
          b.vy *= clamped / speed
          turnInside(b)
          const x = b.x + b.vx * dt
          const y = b.y + b.vy * dt
          if (inside(x, y)) {
            b.x = x
            b.y = y
          } else {
            b.vx = -b.vx
            b.vy = -b.vy
          }
        }
      },

      draw(ctx, colours) {
        ctx.fillStyle = colours.faint
        ctx.fill(glyphPath(), 'evenodd')
        for (const scared of [false, true]) {
          ctx.beginPath()
          for (const b of boids) {
            const afraid =
              !!pointer && Math.hypot(b.x - pointer.x, b.y - pointer.y) < FEAR
            if (afraid !== scared) continue
            const s = Math.hypot(b.vx, b.vy) || 1
            const fx = b.vx / s
            const fy = b.vy / s
            ctx.moveTo(b.x + fx * 26, b.y + fy * 26)
            ctx.lineTo(b.x - fx * 12 - fy * 12, b.y - fy * 12 + fx * 12)
            ctx.lineTo(b.x - fx * 12 + fy * 12, b.y - fy * 12 - fx * 12)
            ctx.closePath()
          }
          ctx.fillStyle = scared ? colours.accent : colours.base
          ctx.fill()
        }
      },
    }
  },
}
