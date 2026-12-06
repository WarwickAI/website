import { H, inside, W } from '../glyph'
import type { Style } from '../types'

const DX = 96 // between layers
const DY = 84 // between neurons in a layer
const EVERY = 1 // seconds between dropout masks
const DROP = 0.3
const REACH = 200
const PULSE = 400 // units per second

interface Neuron {
  x: number
  y: number
  on: boolean
}

export const dropout: Style = {
  id: 'dropout',
  name: 'Dropout network',
  caption:
    'Layers of neurons with dropout switching some off. Wake them with your cursor.',
  accent: 'amber',
  create({ rng }) {
    const layers: Neuron[][] = []
    for (let x = DX / 2; x < W; x += DX) {
      const layer: Neuron[] = []
      for (let y = DY / 2; y < H; y += DY)
        if (inside(x, y)) layer.push({ x, y, on: rng() > DROP })
      layers.push(layer)
    }
    const edges: [Neuron, Neuron][] = []
    for (let c = 0; c < layers.length - 1; c++)
      for (const a of layers[c])
        for (const b of layers[c + 1])
          if (
            Math.abs(a.y - b.y) <= DY * 2.01 &&
            inside((a.x + b.x) / 2, (a.y + b.y) / 2)
          )
            edges.push([a, b])
    let clock = 0
    let front = 0

    return {
      update(dt, t, p) {
        clock += dt
        const resample = clock >= EVERY
        if (resample) clock = 0
        for (const layer of layers)
          for (const n of layer) {
            if (resample) n.on = rng() > DROP
            if (p && Math.hypot(n.x - p.x, n.y - p.y) < REACH) n.on = true
          }
        front = (t * PULSE) % (W + DX)
      },

      draw(ctx, colours) {
        const live = edges.filter(([a, b]) => a.on && b.on)
        ctx.beginPath()
        for (const [a, b] of live) {
          ctx.moveTo(a.x, a.y)
          ctx.lineTo(b.x, b.y)
        }
        ctx.strokeStyle = colours.base
        ctx.globalAlpha = 0.35
        ctx.lineWidth = 4
        ctx.stroke()

        ctx.beginPath()
        for (const layer of layers)
          for (const n of layer)
            if (!n.on) {
              ctx.moveTo(n.x + 13, n.y)
              ctx.arc(n.x, n.y, 13, 0, Math.PI * 2)
            }
        ctx.globalAlpha = 0.5
        ctx.lineWidth = 5
        ctx.stroke()
        ctx.globalAlpha = 1

        ctx.beginPath()
        for (const layer of layers)
          for (const n of layer)
            if (n.on) {
              ctx.moveTo(n.x + 17, n.y)
              ctx.arc(n.x, n.y, 17, 0, Math.PI * 2)
            }
        ctx.fillStyle = colours.base
        ctx.fill()

        // The forward pass: a pulse sweeping across, layer to layer
        ctx.beginPath()
        for (const [a, b] of live) {
          const f = (front - a.x) / (b.x - a.x)
          if (f < 0 || f > 1) continue
          const x = a.x + (b.x - a.x) * f
          const y = a.y + (b.y - a.y) * f
          ctx.moveTo(x + 10, y)
          ctx.arc(x, y, 10, 0, Math.PI * 2)
        }
        ctx.fillStyle = colours.accent
        ctx.fill()
      },
    }
  },
}
