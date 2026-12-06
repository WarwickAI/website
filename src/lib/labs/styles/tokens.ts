import { glyphPath, H, W } from '../glyph'
import type { Pointer, Style } from '../types'

const ROW = 64
const GAP = 8
const EVERY = 4 // seconds between re-tokenising a row
const FADE = 0.4

interface Token {
  x: number
  w: number
  shade: number
}

interface Row {
  y: number
  tokens: Token[]
  old: Token[]
  fade: number // 0 → 1 as the new tokens replace the old
}

export const tokens: Style = {
  id: 'tokens',
  name: 'Tokens',
  caption:
    'The letters as a tokenizer sees text. Point at a token to highlight it.',
  accent: 'teal',
  create({ rng }) {
    const tokenise = (): Token[] => {
      const out: Token[] = []
      for (let x = -rng() * 200; x < W;) {
        const w = 60 + rng() * 260
        out.push({ x, w, shade: 1 + Math.floor(rng() * 4) })
        x += w
      }
      return out
    }
    const rows: Row[] = []
    for (let y = 0; y < H; y += ROW)
      rows.push({ y, tokens: tokenise(), old: [], fade: 1 })
    let clock = 0
    let pointer: Pointer | null = null

    return {
      update(dt, _t, p) {
        pointer = p
        clock += dt
        if (clock >= EVERY) {
          clock = 0
          const row = rows[Math.floor(rng() * rows.length)]
          row.old = row.tokens
          row.tokens = tokenise()
          row.fade = 0
        }
        for (const row of rows) row.fade = Math.min(1, row.fade + dt / FADE)
      },

      draw(ctx, colours) {
        ctx.save()
        ctx.clip(glyphPath(), 'evenodd')
        const groups = new Map<string, [number, Token, number][]>() // colour → [y, token, alpha]
        const add = (
          colour: string,
          y: number,
          token: Token,
          alpha: number,
        ) => {
          if (!groups.has(colour)) groups.set(colour, [])
          groups.get(colour)!.push([y, token, alpha])
        }
        for (const row of rows) {
          const hit =
            pointer && pointer.y >= row.y && pointer.y < row.y + ROW
              ? row.tokens.findIndex(
                  (t) => pointer!.x >= t.x && pointer!.x < t.x + t.w,
                )
              : -1
          row.tokens.forEach((token, k) => {
            const colour =
              k === hit
                ? colours.accent
                : hit >= 0 && Math.abs(k - hit) === 1
                  ? colours.shades[0]
                  : colours.shades[token.shade]
            add(colour, row.y, token, row.fade)
          })
          if (row.fade < 1)
            for (const token of row.old)
              add(colours.shades[token.shade], row.y, token, 1 - row.fade)
        }
        for (const [colour, list] of groups) {
          ctx.fillStyle = colour
          for (const alpha of new Set(list.map(([, , a]) => a))) {
            ctx.globalAlpha = alpha
            ctx.beginPath()
            for (const [y, t, a] of list)
              if (a === alpha)
                ctx.roundRect(t.x, y + GAP / 2, t.w - GAP, ROW - GAP, 14)
            ctx.fill()
          }
        }
        ctx.globalAlpha = 1
        ctx.restore()
      },
    }
  },
}
