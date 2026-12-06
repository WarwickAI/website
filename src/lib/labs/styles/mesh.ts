import { delaunay, edgePoints, samplePoints } from '../geometry'
import { inside, noise } from '../glyph'
import type { Pointer, Style } from '../types'

const VERTICES = 330
const REACH = 250

export const mesh: Style = {
  id: 'mesh',
  name: 'Triangle mesh',
  caption:
    'A low-poly mesh of the letters, lit from your cursor. Push it around.',
  accent: 'teal',
  create({ rng }) {
    const edge = edgePoints(200, rng)
    const homes = [...edge, ...samplePoints(VERTICES - edge.length, rng)]
    const index = new Map(homes.map((p, i) => [p, i]))
    // Keep faces inside the letters: the centroid and every edge, nudged
    // slightly inwards so edges along the outline still count
    const faces = delaunay(homes)
      .filter((t) => {
        const cx = (t[0].x + t[1].x + t[2].x) / 3
        const cy = (t[0].y + t[1].y + t[2].y) / 3
        return (
          inside(cx, cy) &&
          t.every((a, k) => {
            const b = t[(k + 1) % 3]
            const mx = (a.x + b.x) / 2
            const my = (a.y + b.y) / 2
            return inside(mx + (cx - mx) * 0.1, my + (cy - my) * 0.1)
          })
        )
      })
      .map((t) => t.map((p) => index.get(p)!))
    const tint = faces.map(() => Math.floor(rng() * 3) + 1)
    const n = noise(rng, 400)
    const at: Pointer[] = homes.map((h) => ({ ...h }))
    let pointer: Pointer | null = null

    return {
      update(_dt, t, p) {
        pointer = p
        homes.forEach((h, i) => {
          let x = h.x + (n(h.x + t * 30, h.y) - 0.5) * 30
          let y = h.y + (n(h.x, h.y + t * 30 + 999) - 0.5) * 30
          if (p) {
            const d = Math.hypot(x - p.x, y - p.y) || 1
            if (d < REACH) {
              const push = (1 - d / REACH) * 80
              x += ((x - p.x) / d) * push
              y += ((y - p.y) / d) * push
            }
          }
          at[i] = { x, y }
        })
      },

      draw(ctx, colours) {
        const groups = new Map<string, number[][]>()
        faces.forEach((face, f) => {
          const [a, b, c] = face.map((i) => at[i])
          let colour: string
          if (pointer && contains(a, b, c, pointer)) colour = colours.accent
          else if (pointer) {
            const d = Math.hypot(
              (a.x + b.x + c.x) / 3 - pointer.x,
              (a.y + b.y + c.y) / 3 - pointer.y,
            )
            const light = Math.min(
              4,
              Math.max(0, Math.floor((1 - d / 1500) * 5)),
            )
            colour = colours.shades[Math.min(4, Math.max(1, light))]
          } else colour = colours.shades[tint[f]]
          if (!groups.has(colour)) groups.set(colour, [])
          groups.get(colour)!.push(face)
        })
        for (const [colour, list] of groups) {
          ctx.beginPath()
          for (const face of list) {
            const [a, b, c] = face.map((i) => at[i])
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.lineTo(c.x, c.y)
            ctx.closePath()
          }
          ctx.fillStyle = colour
          ctx.fill()
          ctx.strokeStyle = colours.background
          ctx.lineWidth = 5
          ctx.lineJoin = 'round'
          ctx.stroke()
        }
      },
    }
  },
}

function contains(a: Pointer, b: Pointer, c: Pointer, p: Pointer) {
  const side = (u: Pointer, v: Pointer) =>
    (v.x - u.x) * (p.y - u.y) - (v.y - u.y) * (p.x - u.x)
  const s1 = side(a, b)
  const s2 = side(b, c)
  const s3 = side(c, a)
  return (s1 >= 0 && s2 >= 0 && s3 >= 0) || (s1 <= 0 && s2 <= 0 && s3 <= 0)
}
