import { glyphPath, H, inside, PAD, W } from '../glyph'
import type { Pointer, Style } from '../types'

const POINTS = 1500
const EVERY = 0.1 // seconds between new data points
const GROW = 0.4

interface Datum {
  x: number
  y: number
  label: boolean // the class it's drawn as
  wrong: boolean // misclassified
  scale: number
}

export const boundary: Style = {
  id: 'boundary',
  name: 'Decision boundary',
  caption:
    'The logo as a classifier’s decision boundary. Your cursor is a probe.',
  accent: 'coral',
  create({ rng }) {
    const datum = (scale: number): Datum => {
      const x = -PAD * 0.8 + rng() * (W + PAD * 1.6)
      const y = -PAD * 0.8 + rng() * (H + PAD * 1.6)
      const wrong = rng() < 0.02
      return { x, y, label: inside(x, y) !== wrong, wrong, scale }
    }
    const data = Array.from({ length: POINTS }, () => datum(1))
    let clock = 0
    let pointer: Pointer | null = null

    return {
      update(dt, _t, p) {
        pointer = p
        clock += dt
        for (; clock >= EVERY; clock -= EVERY)
          data[Math.floor(rng() * POINTS)] = datum(0)
        for (const d of data) d.scale = Math.min(1, d.scale + dt / GROW)
      },

      draw(ctx, colours) {
        ctx.fillStyle = colours.faint
        ctx.fill(glyphPath(), 'evenodd')
        ctx.setLineDash([34, 22])
        ctx.strokeStyle = colours.base
        ctx.lineWidth = 6
        ctx.stroke(glyphPath())
        ctx.setLineDash([])

        const crosses = (wrong: boolean) => {
          ctx.beginPath()
          for (const d of data)
            if (!d.label && d.wrong === wrong) {
              const s = 12 * d.scale
              ctx.moveTo(d.x - s, d.y - s)
              ctx.lineTo(d.x + s, d.y + s)
              ctx.moveTo(d.x + s, d.y - s)
              ctx.lineTo(d.x - s, d.y + s)
            }
          ctx.stroke()
        }
        const dots = (wrong: boolean) => {
          ctx.beginPath()
          for (const d of data)
            if (d.label && d.wrong === wrong) {
              const r = 17 * d.scale
              ctx.moveTo(d.x + r, d.y)
              ctx.arc(d.x, d.y, r, 0, Math.PI * 2)
            }
          ctx.fill()
        }
        ctx.lineWidth = 6
        ctx.strokeStyle = colours.shades[2]
        crosses(false)
        ctx.fillStyle = colours.base
        dots(false)
        ctx.strokeStyle = ctx.fillStyle = colours.accent
        crosses(true)
        dots(true)

        if (!pointer) return
        // The probe: what the classifier predicts here
        const { x, y } = pointer
        ctx.beginPath()
        ctx.arc(x, y, 60, 0, Math.PI * 2)
        ctx.strokeStyle = colours.accent
        ctx.lineWidth = 8
        ctx.stroke()
        ctx.beginPath()
        if (inside(x, y)) {
          ctx.arc(x, y, 30, 0, Math.PI * 2)
          ctx.fillStyle = colours.accent
          ctx.fill()
        } else {
          ctx.moveTo(x - 24, y - 24)
          ctx.lineTo(x + 24, y + 24)
          ctx.moveTo(x + 24, y - 24)
          ctx.lineTo(x - 24, y + 24)
          ctx.lineWidth = 10
          ctx.stroke()
        }
      },
    }
  },
}
