import { H, inside, noise, W } from '../glyph'
import type { Style } from '../types'

const C = 64
const RISE = 18 // offset per unit of height
const REACH = 250

export const blocks: Style = {
  id: 'blocks',
  name: 'Tensor blocks',
  caption:
    'The letters built from 3D blocks, like a tensor. Raise them with your cursor.',
  accent: 'blue',
  create({ rng }) {
    const rows: { x: number; y: number }[][] = []
    for (let y = 0; y < H; y += C) {
      const row: { x: number; y: number }[] = []
      for (let x = 0; x < W; x += C)
        if (inside(x + C / 2, y + C / 2)) row.push({ x, y })
      rows.push(row)
    }
    const n = noise(rng, 500)
    let heights: number[][] = rows.map((r) => r.map(() => 1))

    return {
      update(_dt, t, p) {
        heights = rows.map((row) =>
          row.map(({ x, y }) => {
            let h = 1 + 2 * n(x, y + 60 * t)
            if (p) {
              const d = Math.hypot(x + C / 2 - p.x, y + C / 2 - p.y)
              if (d < REACH) h += 1.5 * (1 - d / REACH)
            }
            return h
          }),
        )
      },

      draw(ctx, colours) {
        ctx.strokeStyle = colours.background
        ctx.lineWidth = 2
        ctx.lineJoin = 'round'
        // Row by row, back to front, so nearer blocks cover farther ones
        rows.forEach((row, r) => {
          const faces = [
            { colour: colours.shades[3], path: new Path2D() }, // right
            { colour: colours.shades[2], path: new Path2D() }, // bottom
            { colour: colours.shades[4], path: new Path2D() }, // top
            { colour: colours.accent, path: new Path2D() }, // top of the tallest
          ]
          row.forEach(({ x, y }, k) => {
            const h = heights[r][k]
            const d = RISE * h
            const quad = (path: Path2D, points: number[]) => {
              path.moveTo(points[0], points[1])
              for (let i = 2; i < points.length; i += 2)
                path.lineTo(points[i], points[i + 1])
              path.closePath()
            }
            quad(faces[0].path, [
              x + C,
              y,
              x + C,
              y + C,
              x + C - d,
              y + C - d,
              x + C - d,
              y - d,
            ])
            quad(faces[1].path, [
              x,
              y + C,
              x + C,
              y + C,
              x + C - d,
              y + C - d,
              x - d,
              y + C - d,
            ])
            quad(faces[h > 2.5 ? 3 : 2].path, [
              x - d,
              y - d,
              x + C - d,
              y - d,
              x + C - d,
              y + C - d,
              x - d,
              y + C - d,
            ])
          })
          for (const { colour, path } of faces) {
            ctx.fillStyle = colour
            ctx.fill(path)
            ctx.stroke(path)
          }
        })
      },
    }
  },
}
