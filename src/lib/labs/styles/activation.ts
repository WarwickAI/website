import { makeGrid } from '../geometry'
import { noise } from '../glyph'
import type { Pointer, Style } from '../types'

const STEP = 58

export const activation: Style = {
  id: 'activation',
  name: 'Activation map',
  caption: 'Dots swell like a heatmap of activations. Your cursor is a spike.',
  accent: 'amber',
  create({ rng }) {
    const grid = makeGrid(STEP)
    const n1 = noise(rng, 700)
    const n2 = noise(rng, 240)
    const on: Pointer[] = []
    const off: Pointer[] = []
    for (let j = 0; j < grid.rows; j++)
      for (let i = 0; i < grid.cols; i++)
        (grid.mask[j * grid.cols + i] ? on : off).push({
          x: (i + 0.5) * STEP,
          y: (j + 0.5) * STEP,
        })
    const values = new Float32Array(on.length)

    return {
      update(_dt, t, pointer) {
        on.forEach(({ x, y }, k) => {
          let v = 0.6 * n1(x, y + 120 * t) + 0.4 * n2(x, y + 120 * t)
          if (pointer)
            v +=
              0.8 *
              Math.exp(
                -((x - pointer.x) ** 2 + (y - pointer.y) ** 2) / (2 * 150 ** 2),
              )
          values[k] = Math.min(v, 1)
        })
      },

      draw(ctx, colours) {
        ctx.beginPath()
        for (const { x, y } of off) {
          ctx.moveTo(x + 5, y)
          ctx.arc(x, y, 5, 0, Math.PI * 2)
        }
        ctx.fillStyle = colours.faint
        ctx.fill()
        for (const hot of [false, true]) {
          ctx.beginPath()
          on.forEach(({ x, y }, k) => {
            if (values[k] > 0.85 !== hot) return
            const r = STEP * 0.5 * (0.3 + 0.7 * values[k])
            ctx.moveTo(x + r, y)
            ctx.arc(x, y, r, 0, Math.PI * 2)
          })
          ctx.fillStyle = hot ? colours.accent : colours.base
          ctx.fill()
        }
      },
    }
  },
}
