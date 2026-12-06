import { samplePoints } from '../geometry'
import { glyphPath, inside, noise } from '../glyph'
import type { Pointer, Style } from '../types'

const PARTICLES = 900
const TRAIL = 10
const SPEED = 220
const LIFE = 2
const SLANT = Math.atan2(1426, -650) // along the logo's strokes

export const flow: Style = {
  id: 'flow',
  name: 'Gradient flow',
  caption:
    'Particles roll downhill like gradient descent. Your cursor is the minimum.',
  accent: 'coral',
  create({ rng }) {
    const n = noise(rng, 500)
    const spawn = () => {
      const [p] = samplePoints(1, rng)
      return {
        trail: Array.from({ length: TRAIL }, () => ({ ...p })),
        age: rng() * LIFE,
      }
    }
    const particles = Array.from({ length: PARTICLES }, spawn)
    let pointer: Pointer | null = null

    return {
      update(dt, _t, p) {
        pointer = p
        particles.forEach((particle, i) => {
          const head = particle.trail[0]
          const a = SLANT + (n(head.x, head.y) - 0.5) * 0.8 * Math.PI
          let vx = Math.cos(a) * SPEED
          let vy = Math.sin(a) * SPEED
          if (p) {
            const d = Math.hypot(p.x - head.x, p.y - head.y) || 1
            const pull = (SPEED * 2) / (1 + d / 400)
            vx += ((p.x - head.x) / d) * pull
            vy += ((p.y - head.y) / d) * pull
          }
          const next = { x: head.x + vx * dt, y: head.y + vy * dt }
          particle.age += dt
          if (!inside(next.x, next.y) || particle.age > LIFE)
            particles[i] = { ...spawn(), age: 0 }
          else particle.trail = [next, ...particle.trail.slice(0, TRAIL - 1)]
        })
      },

      draw(ctx, colours) {
        ctx.fillStyle = colours.faint
        ctx.fill(glyphPath(), 'evenodd')
        ctx.beginPath()
        for (const { trail } of particles) {
          ctx.moveTo(trail[0].x, trail[0].y)
          for (const q of trail.slice(1)) ctx.lineTo(q.x, q.y)
        }
        ctx.strokeStyle = colours.base
        ctx.globalAlpha = 0.8
        ctx.lineWidth = 7
        ctx.lineCap = 'round'
        ctx.stroke()
        ctx.globalAlpha = 1
        if (!pointer) return
        ctx.beginPath()
        ctx.arc(pointer.x, pointer.y, 50, 0, Math.PI * 2)
        ctx.strokeStyle = colours.accent
        ctx.lineWidth = 10
        ctx.stroke()
      },
    }
  },
}
