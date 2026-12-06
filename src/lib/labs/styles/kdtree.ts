import { inside, rng as seeded, W, H } from '../glyph'
import type { Pointer, Style } from '../types'

interface Leaf {
  x0: number
  y0: number
  x1: number
  y1: number
  shade: number
  splits: number[] // ancestors' split lines, flat [x1, y1, x2, y2, ...]
}

const REACH = 200

const cover = (x0: number, y0: number, x1: number, y1: number) => {
  let c = 0
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++)
      c += +inside(
        x0 + ((x1 - x0) * (i + 0.5)) / 5,
        y0 + ((y1 - y0) * (j + 0.5)) / 5,
      )
  return c / 25
}

// Recursively split a box, keeping the leaves that are mostly letter
function grow(
  random: () => number,
  box: [number, number, number, number],
  depth: number,
  splits: number[],
  minSize: (x0: number, y0: number, x1: number, y1: number) => number,
  out: Leaf[],
) {
  const [x0, y0, x1, y1] = box
  const f = cover(x0, y0, x1, y1)
  const w = x1 - x0
  const h = y1 - y0
  if (f === 0 && depth > 3) return
  if (
    (f === 1 && depth > 3 && random() < 0.5) ||
    Math.max(w, h) < minSize(x0, y0, x1, y1)
  ) {
    if (f > 0.5)
      out.push({ x0, y0, x1, y1, shade: 1 + Math.floor(random() * 4), splits })
    return
  }
  const t = 0.3 + 0.4 * random()
  if (w > h) {
    const m = x0 + w * t
    const s = [...splits, m, y0, m, y1]
    grow(random, [x0, y0, m, y1], depth + 1, s, minSize, out)
    grow(random, [m, y0, x1, y1], depth + 1, s, minSize, out)
  } else {
    const m = y0 + h * t
    const s = [...splits, x0, m, x1, m]
    grow(random, [x0, y0, x1, m], depth + 1, s, minSize, out)
    grow(random, [x0, m, x1, y1], depth + 1, s, minSize, out)
  }
}

const distance = (l: Leaf, p: Pointer) =>
  Math.hypot(
    Math.max(l.x0 - p.x, 0, p.x - l.x1),
    Math.max(l.y0 - p.y, 0, p.y - l.y1),
  )

export const kdtree: Style = {
  id: 'kdtree',
  name: 'k-d tree',
  caption:
    'A k-d tree splitting space like a decision tree. It refines near you.',
  accent: 'amber',
  create({ rng }) {
    const base: Leaf[] = []
    grow(rng, [0, 0, W, H], 0, [], () => 40, base)
    let leaves = base
    let pointer: Pointer | null = null

    return {
      update(_dt, _t, p) {
        pointer = p
        if (!p) {
          leaves = base
          return
        }
        // Leaves near the cursor split further, finer the closer they are
        leaves = []
        for (const leaf of base) {
          const d = distance(leaf, p)
          if (d >= REACH) {
            leaves.push(leaf)
            continue
          }
          grow(
            seeded(`${leaf.x0},${leaf.y0}`),
            [leaf.x0, leaf.y0, leaf.x1, leaf.y1],
            4,
            leaf.splits,
            (x0, y0, x1, y1) =>
              12 +
              (distance({ x0, y0, x1, y1, shade: 0, splits: [] }, p) / REACH) *
                40,
            leaves,
          )
        }
      },

      draw(ctx, colours) {
        const under = pointer && leaves.find((l) => distance(l, pointer!) === 0)
        for (let shade = 1; shade <= 4; shade++) {
          ctx.beginPath()
          for (const l of leaves)
            if (l.shade === shade && l !== under)
              ctx.rect(l.x0, l.y0, l.x1 - l.x0, l.y1 - l.y0)
          ctx.fillStyle = colours.shades[shade]
          ctx.fill()
          ctx.strokeStyle = colours.background
          ctx.lineWidth = 5
          ctx.stroke()
        }
        if (!under) return
        ctx.fillStyle = colours.accent
        ctx.fillRect(
          under.x0,
          under.y0,
          under.x1 - under.x0,
          under.y1 - under.y0,
        )
        ctx.beginPath()
        for (let k = 0; k < under.splits.length; k += 4) {
          ctx.moveTo(under.splits[k], under.splits[k + 1])
          ctx.lineTo(under.splits[k + 2], under.splits[k + 3])
        }
        ctx.strokeStyle = colours.accent
        ctx.lineWidth = 6
        ctx.stroke()
      },
    }
  },
}
