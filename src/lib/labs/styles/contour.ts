import { marchingSquares, softField } from '../geometry'
import { noise } from '../glyph'
import type { Pointer, Style } from '../types'

const CELL = 36
const LEVELS = [0.12, 0.25, 0.38, 0.5, 0.65, 0.8]
const REACH = 300

export const contour: Style = {
  id: 'contour',
  name: 'Contour map',
  caption: 'The letters are peaks on a contour map. Your cursor raises a hill.',
  accent: 'teal',
  create({ rng }) {
    const soft = softField(CELL)
    const { cols, rows, origin } = soft
    const n = noise(rng, 900)
    const f = new Float32Array(soft.field.length)
    let segments: number[][] = []
    let pointer: Pointer | null = null

    return {
      update(_dt, t, p) {
        pointer = p
        for (let j = 0; j < rows; j++)
          for (let i = 0; i < cols; i++) {
            const x = origin.x + i * CELL
            const y = origin.y + j * CELL
            let v = soft.field[j * cols + i] + 0.3 * (n(x + 60 * t, y) - 0.5)
            if (p)
              v +=
                0.4 *
                Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / (2 * 250 ** 2))
            f[j * cols + i] = v
          }
        segments = LEVELS.map((level) =>
          marchingSquares(f, cols, rows, CELL, origin, level),
        )
      },

      draw(ctx, colours) {
        ctx.lineCap = 'round'
        LEVELS.forEach((level, k) => {
          const segs = segments[k] ?? []
          const bold = level === 0.5
          for (const accent of [false, true]) {
            ctx.beginPath()
            for (let s = 0; s < segs.length; s += 4) {
              const near =
                pointer &&
                Math.hypot(
                  (segs[s] + segs[s + 2]) / 2 - pointer.x,
                  (segs[s + 1] + segs[s + 3]) / 2 - pointer.y,
                ) < REACH
              if (!!near !== accent) continue
              ctx.moveTo(segs[s], segs[s + 1])
              ctx.lineTo(segs[s + 2], segs[s + 3])
            }
            ctx.lineWidth = bold ? 18 : 7
            ctx.globalAlpha = bold || accent ? 1 : 0.5
            ctx.strokeStyle = accent ? colours.accent : colours.base
            ctx.stroke()
          }
        })
        ctx.globalAlpha = 1
      },
    }
  },
}
