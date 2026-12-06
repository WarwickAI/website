import { edgePoints, samplePoints } from '../geometry'
import { inside, noise } from '../glyph'
import type { Pointer, Style } from '../types'

const NODES = 340
const LINK = 300
const REACH = 300

export const network: Style = {
  id: 'network',
  name: 'Network',
  caption: 'Nodes and links, like a neural net. Push the nodes around.',
  accent: 'blue',
  create({ rng }) {
    const edge = edgePoints(150, rng)
    const homes = [...edge, ...samplePoints(NODES - edge.length, rng)]
    const sizes = homes.map(() => 12 + rng() * 20)
    const n = noise(rng, 500)
    const xs = new Float32Array(homes.length)
    const ys = new Float32Array(homes.length)
    let links: number[] = []
    let pointer: Pointer | null = null

    return {
      update(_dt, t, p) {
        pointer = p
        homes.forEach((h, i) => {
          let x = h.x + (n(h.x + t * 40, h.y) - 0.5) * 50
          let y = h.y + (n(h.x, h.y + t * 40 + 999) - 0.5) * 50
          if (p) {
            const d = Math.hypot(x - p.x, y - p.y) || 1
            if (d < REACH) {
              const push = (1 - d / REACH) ** 2 * 120
              x += ((x - p.x) / d) * push
              y += ((y - p.y) / d) * push
            }
          }
          xs[i] = x
          ys[i] = y
        })

        // Each node links to its 3 nearest neighbours if the link stays in the letters
        links = []
        const nearest = [0, 0, 0]
        const dist = [0, 0, 0]
        for (let i = 0; i < homes.length; i++) {
          dist.fill(LINK)
          nearest.fill(-1)
          for (let j = 0; j < homes.length; j++) {
            if (j === i) continue
            const d = Math.hypot(xs[i] - xs[j], ys[i] - ys[j])
            if (d >= dist[2]) continue
            let k = 2
            while (k > 0 && d < dist[k - 1]) {
              dist[k] = dist[k - 1]
              nearest[k] = nearest[k - 1]
              k--
            }
            dist[k] = d
            nearest[k] = j
          }
          for (const j of nearest)
            if (j > i && inside((xs[i] + xs[j]) / 2, (ys[i] + ys[j]) / 2))
              links.push(i, j)
        }
      },

      draw(ctx, colours) {
        ctx.beginPath()
        for (let k = 0; k < links.length; k += 2) {
          ctx.moveTo(xs[links[k]], ys[links[k]])
          ctx.lineTo(xs[links[k + 1]], ys[links[k + 1]])
        }
        ctx.strokeStyle = colours.base
        ctx.globalAlpha = 0.6
        ctx.lineWidth = 8
        ctx.stroke()
        ctx.globalAlpha = 1

        const near = (i: number) =>
          pointer && Math.hypot(xs[i] - pointer.x, ys[i] - pointer.y) < REACH
        for (const [colour, wanted] of [
          [colours.base, false],
          [colours.accent, true],
        ] as const) {
          ctx.beginPath()
          for (let i = 0; i < homes.length; i++) {
            if (!!near(i) !== wanted) continue
            ctx.moveTo(xs[i] + sizes[i], ys[i])
            ctx.arc(xs[i], ys[i], sizes[i], 0, Math.PI * 2)
          }
          ctx.fillStyle = colour
          ctx.fill()
        }
      },
    }
  },
}
