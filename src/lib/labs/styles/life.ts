import { makeGrid } from '../geometry'
import { glyphPath } from '../glyph'
import type { Style } from '../types'

const C = 28
const TICK = 0.12
const REVIVE = 0.005 // share of the letters' cells brought back each step

// Conway's B3/S23; cells outside the mask are always dead
export function lifeStep(
  cells: Uint8Array,
  cols: number,
  rows: number,
  mask: Uint8Array,
) {
  const next = new Uint8Array(cells.length)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i
      if (!mask[k]) continue
      let n = 0
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue
          const a = i + di
          const b = j + dj
          if (a >= 0 && b >= 0 && a < cols && b < rows) n += cells[b * cols + a]
        }
      next[k] = +(n === 3 || (n === 2 && cells[k] === 1))
    }
  return next
}

export const life: Style = {
  id: 'life',
  name: 'Game of Life',
  caption: 'Conway’s Game of Life, living inside the letters. Draw new cells.',
  accent: 'teal',
  create({ rng }) {
    const { cols, rows, mask } = makeGrid(C)
    const letters = [...mask.keys()].filter((k) => mask[k])
    let cells = mask.map((m) => +(m === 1 && rng() < 0.35))
    let previous = cells
    let clock = 0

    return {
      update(dt, _t, p) {
        clock += dt
        for (; clock >= TICK; clock -= TICK) {
          previous = cells
          cells = lifeStep(cells, cols, rows, mask)
          for (let r = 0; r < letters.length * REVIVE; r++)
            cells[letters[Math.floor(rng() * letters.length)]] = 1
        }
        if (!p) return
        const pi = Math.floor(p.x / C)
        const pj = Math.floor(p.y / C)
        for (let j = pj - 2; j <= pj + 2; j++)
          for (let i = pi - 2; i <= pi + 2; i++)
            if (i >= 0 && j >= 0 && i < cols && j < rows && mask[j * cols + i])
              cells[j * cols + i] = 1
      },

      draw(ctx, colours) {
        ctx.fillStyle = colours.faint
        ctx.fill(glyphPath(), 'evenodd')
        for (const newborn of [false, true]) {
          ctx.beginPath()
          for (let k = 0; k < cells.length; k++)
            if (cells[k] && (previous[k] === 0) === newborn)
              ctx.rect((k % cols) * C, Math.floor(k / cols) * C, C - 3, C - 3)
          ctx.fillStyle = newborn ? colours.accent : colours.base
          ctx.fill()
        }
      },
    }
  },
}
