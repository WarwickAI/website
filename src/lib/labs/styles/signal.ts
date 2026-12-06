import { H, inside, PAD, W } from '../glyph'
import type { Pointer, Style } from '../types'

const ROW = 46
const STEP = 8
const AMPLITUDE = 20
const REACH = 250

export const signal: Style = {
  id: 'signal',
  name: 'Signal',
  caption:
    'Rows of waveforms that only spike inside the letters. Amplify them.',
  accent: 'blue',
  create({ rng }) {
    const xs: number[] = []
    for (let x = -PAD; x <= W + PAD; x += STEP) xs.push(x)
    const rows: {
      y: number
      freq: number
      phase: number
      soft: Float32Array
    }[] = []
    for (let y = ROW / 2; y < H; y += ROW)
      rows.push({
        y,
        freq: 0.05 + rng() * 0.04,
        phase: rng() * Math.PI * 2,
        soft: Float32Array.from(
          xs,
          (x) => (+inside(x - 16, y) + +inside(x, y) + +inside(x + 16, y)) / 3,
        ),
      })
    let time = 0
    let pointer: Pointer | null = null

    return {
      update(_dt, t, p) {
        time = t
        pointer = p
      },

      draw(ctx, colours) {
        ctx.lineWidth = 5
        ctx.lineJoin = 'round'
        for (const accent of [false, true]) {
          ctx.beginPath()
          for (const row of rows) {
            const near = !!pointer && Math.abs(row.y - pointer.y) < 120
            if (near !== accent) continue
            xs.forEach((x, k) => {
              let a = AMPLITUDE * row.soft[k]
              if (
                pointer &&
                Math.hypot(x - pointer.x, row.y - pointer.y) < REACH
              )
                a *= 1.6
              const y =
                row.y + Math.sin(x * row.freq + row.phase + 2 * time) * a
              if (k) ctx.lineTo(x, y)
              else ctx.moveTo(x, y)
            })
          }
          ctx.strokeStyle = accent ? colours.accent : colours.base
          ctx.stroke()
        }
      },
    }
  },
}
