import { fillRuns, makeGrid } from '../geometry'
import { glyphPath, H, W } from '../glyph'
import type { Pointer, Style } from '../types'

const LINES = 16

interface Neuron {
  x: number // a point the line passes through
  y: number
  angle: number
  spin: number
}

export const regions: Style = {
  id: 'regions',
  name: 'Linear regions',
  caption:
    'Each line is a ReLU neuron; together they shatter the letters. Bend one.',
  accent: 'teal',
  create({ rng }) {
    const base = makeGrid(16)
    // Fill every cell and let the letters' clip give crisp edges
    const grid = { ...base, mask: new Uint8Array(base.mask.length).fill(1) }
    const neurons: Neuron[] = Array.from({ length: LINES }, () => ({
      x: rng() * W,
      y: rng() * H,
      angle: rng() * Math.PI,
      spin: (rng() - 0.5) * 0.1,
    }))
    let pointer: Pointer | null = null

    // Each neuron's direction, worked out once a frame rather than once a cell
    const cos = new Float64Array(LINES)
    const sin = new Float64Array(LINES)
    const region = (x: number, y: number) => {
      let h = 7
      for (let k = 0; k < LINES; k++) {
        const n = neurons[k]
        const side = cos[k] * (x - n.x) + sin[k] * (y - n.y) > 0
        h = (Math.imul(h, 31) + +side) >>> 0
      }
      return h
    }

    return {
      update(dt, _t, p) {
        pointer = p
        for (const n of neurons) n.angle += n.spin * dt
        if (!p) return
        // The neuron nearest the cursor eases round to pass through it
        let nearest = neurons[0]
        let best = Infinity
        for (const n of neurons) {
          const d = Math.abs(
            Math.cos(n.angle) * (p.x - n.x) + Math.sin(n.angle) * (p.y - n.y),
          )
          if (d < best) [nearest, best] = [n, d]
        }
        const ease = Math.min(1, dt / 0.3)
        nearest.x += (p.x - nearest.x) * ease
        nearest.y += (p.y - nearest.y) * ease
      },

      draw(ctx, colours) {
        neurons.forEach((n, k) => {
          cos[k] = Math.cos(n.angle)
          sin[k] = Math.sin(n.angle)
        })
        const here = pointer && region(pointer.x, pointer.y)
        ctx.save()
        ctx.clip(glyphPath(), 'evenodd')
        fillRuns(ctx, grid, (x, y) => {
          const h = region(x, y)
          return h === here ? colours.accent : colours.shades[1 + (h % 4)]
        })
        ctx.beginPath()
        for (let k = 0; k < LINES; k++) {
          const n = neurons[k]
          const dx = -sin[k] * 1e4
          const dy = cos[k] * 1e4
          ctx.moveTo(n.x - dx, n.y - dy)
          ctx.lineTo(n.x + dx, n.y + dy)
        }
        ctx.strokeStyle = colours.background
        ctx.lineWidth = 6
        ctx.stroke()
        ctx.restore()
      },
    }
  },
}
