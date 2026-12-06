import { glyphPath, H, inside, W } from '../glyph'
import type { Style } from '../types'

const P = 104 // patch size
const GAP = 10
const STEP = 1.5 // seconds per "training step"
const FLASH = 0.6

interface Patch {
  x: number
  y: number
  masked: boolean
  flash: number
}

export const patches: Style = {
  id: 'patches',
  name: 'Masked patches',
  caption:
    'Image patches, as a vision transformer sees them. Point to unmask them.',
  accent: 'coral',
  create({ rng }) {
    const list: Patch[] = []
    for (let y = -P * 0.3; y < H; y += P)
      for (let x = -P * 0.2; x < W; x += P) {
        let any = false
        for (let i = 0; i < 5 && !any; i++)
          for (let j = 0; j < 5 && !any; j++)
            any = inside(x + (P * (i + 0.5)) / 5, y + (P * (j + 0.5)) / 5)
        if (any) list.push({ x, y, masked: rng() < 0.3, flash: 0 })
      }
    let clock = 0

    return {
      update(dt, _t, pointer) {
        clock += dt
        const resample = clock >= STEP
        if (resample) clock = 0
        for (const p of list) {
          const near =
            pointer &&
            Math.abs(p.x + P / 2 - pointer.x) < P * 1.5 &&
            Math.abs(p.y + P / 2 - pointer.y) < P * 1.5
          const masked = near ? false : resample ? rng() < 0.3 : p.masked
          if (p.masked && !masked) p.flash = FLASH
          p.masked = masked
          p.flash = Math.max(0, p.flash - dt)
        }
      },

      draw(ctx, colours) {
        const rect = (p: Patch) =>
          ctx.rect(p.x + GAP / 2, p.y + GAP / 2, P - GAP, P - GAP)

        ctx.beginPath()
        list.filter((p) => p.masked).forEach(rect)
        ctx.fillStyle = colours.faint
        ctx.fill()

        // The letters, seen only through the unmasked patches
        const shown = list.filter((p) => !p.masked)
        ctx.save()
        ctx.beginPath()
        shown.forEach(rect)
        ctx.clip()
        ctx.fillStyle = colours.base
        ctx.fill(glyphPath(), 'evenodd')
        ctx.restore()

        for (const p of shown.filter((p) => p.flash > 0)) {
          ctx.save()
          ctx.beginPath()
          rect(p)
          ctx.clip()
          ctx.globalAlpha = p.flash / FLASH
          ctx.fillStyle = colours.accent
          ctx.fill(glyphPath(), 'evenodd')
          ctx.restore()
        }

        ctx.beginPath()
        shown.forEach(rect)
        ctx.strokeStyle = colours.base
        ctx.globalAlpha = 0.25
        ctx.lineWidth = 3
        ctx.stroke()
        ctx.globalAlpha = 1
      },
    }
  },
}
