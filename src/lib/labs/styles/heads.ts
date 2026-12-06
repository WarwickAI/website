import { glyphPath, H, W } from '../glyph'
import type { Pointer, Style } from '../types'

const DEPTHS = [0.02, 0.04, 0.06, 0] // the last head sits still on top

export const heads: Style = {
  id: 'heads',
  name: 'Multi-head',
  caption:
    'Four attention heads, each seeing the logo from its own angle. Look around.',
  accent: 'coral',
  create({ rng }) {
    const base = DEPTHS.map((d) =>
      d ? { x: (rng() - 0.5) * 140, y: (rng() - 0.5) * 100 } : { x: 0, y: 0 },
    )
    const at: Pointer[] = base.map((b) => ({ ...b }))

    return {
      update(dt, _t, p) {
        const ease = Math.min(1, dt * 6)
        DEPTHS.forEach((depth, k) => {
          const x = base[k].x + (p ? (p.x - W / 2) * depth : 0)
          const y = base[k].y + (p ? (p.y - H / 2) * depth : 0)
          at[k].x += (x - at[k].x) * ease
          at[k].y += (y - at[k].y) * ease
        })
      },

      draw(ctx, colours) {
        const fills = [
          colours.shades[1],
          colours.accent,
          colours.shades[3],
          colours.base,
        ]
        at.forEach(({ x, y }, k) => {
          ctx.save()
          ctx.translate(x, y)
          ctx.globalAlpha = k === 3 ? 0.9 : 0.55
          ctx.fillStyle = fills[k]
          ctx.fill(glyphPath(), 'evenodd')
          ctx.restore()
        })
      },
    }
  },
}
