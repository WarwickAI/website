import { H, inside, W } from '../glyph'
import { atlases } from '../text'
import type { Pointer, Style } from '../types'

const SYMBOLS = '∑∇∂θλσπ∫μεφ∞≈⊗'
const CW = 70
const CH = 80
const REACH = 200

export const symbols: Style = {
  id: 'symbols',
  name: 'Maths symbols',
  caption:
    'The letters filled with the symbols of ML papers. They churn near you.',
  accent: 'pink',
  create({ rng, canvas }) {
    const pick = () => SYMBOLS[Math.floor(rng() * SYMBOLS.length)]
    const cells: { x: number; y: number; symbol: string; next: number }[] = []
    for (let y = CH / 2; y < H; y += CH)
      for (let x = CW / 2; x < W; x += CW)
        if (inside(x, y)) cells.push({ x, y, symbol: pick(), next: rng() * 6 })
    const glyphs = atlases(
      SYMBOLS,
      `italic 78px 'Times New Roman', serif`,
      canvas,
    )
    let pointer: Pointer | null = null

    return {
      update(dt, _t, p) {
        pointer = p
        for (const c of cells) {
          const near = p && Math.hypot(c.x - p.x, c.y - p.y) < REACH
          c.next -= near ? dt * 10 : dt
          if (c.next <= 0) {
            c.symbol = pick()
            c.next = -Math.log(1 - rng()) * 3 // about every 3 s
          }
        }
      },

      draw(ctx, colours) {
        const base = glyphs(colours.base)
        const accent = glyphs(colours.accent)
        for (const c of cells) {
          const near =
            pointer && Math.hypot(c.x - pointer.x, c.y - pointer.y) < REACH
          ;(near ? accent : base).draw(ctx, c.symbol, c.x, c.y, near ? 1.3 : 1)
        }
      },
    }
  },
}
