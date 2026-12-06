import { H, inside, W } from '../glyph'
import { atlases } from '../text'
import type { Pointer, Style } from '../types'

const CW = 44
const CH = 62
const REACH = 120

export const binary: Style = {
  id: 'binary',
  name: 'Binary',
  caption:
    '“Warwick AI Labs” in binary, scrolling through the letters. Flip some bits.',
  accent: 'coral',
  create({ name, canvas }) {
    const bits = [...name]
      .map((c) => c.charCodeAt(0).toString(2).padStart(8, '0'))
      .join('')
    const cells: Pointer[] = []
    for (let y = CH / 2; y < H; y += CH)
      for (let x = CW / 2; x < W; x += CW)
        if (inside(x, y)) cells.push({ x, y })
    const glyphs = atlases(
      '01',
      `bold ${CH}px ui-monospace, Menlo, monospace`,
      canvas,
    )
    let offset = 0
    let pointer: Pointer | null = null

    return {
      update(_dt, t, p) {
        offset = Math.floor(t * 8)
        pointer = p
      },

      draw(ctx, colours) {
        const base = glyphs(colours.base)
        const accent = glyphs(colours.accent)
        cells.forEach(({ x, y }, k) => {
          let bit = bits[(k + offset) % bits.length]
          const flipped =
            pointer && Math.hypot(x - pointer.x, y - pointer.y) < REACH
          if (flipped) bit = bit === '1' ? '0' : '1'
          ctx.globalAlpha = bit === '1' || flipped ? 1 : 0.45
          ;(flipped ? accent : base).draw(ctx, bit, x, y)
        })
        ctx.globalAlpha = 1
      },
    }
  },
}
