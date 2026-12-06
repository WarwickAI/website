import { makeGrid } from '../geometry'
import { glyphPath } from '../glyph'
import type { Style } from '../types'

const C = 22 // cell size
const TICK = 0.08 // seconds per new row

// Wraps around the edges: a fixed edge would leak a regular pattern inwards
export function rule30Step(row: Uint8Array): Uint8Array {
  const n = row.length
  return row.map((c, i) => {
    const pattern = (row[(i + n - 1) % n] << 2) | (c << 1) | row[(i + 1) % n]
    return (30 >> pattern) & 1
  })
}

interface Row {
  cells: Uint8Array
  injected: Uint8Array
}

export const rule30: Style = {
  id: 'rule30',
  name: 'Rule 30',
  caption:
    'Each row of cells follows from the row above by Rule 30. Seed new ones.',
  accent: 'pink',
  create({ rng }) {
    const grid = makeGrid(C)
    const { cols, rows: count } = grid
    let row: Uint8Array = Uint8Array.from({ length: cols }, () =>
      rng() < 0.5 ? 1 : 0,
    )
    const rows: Row[] = []
    for (let j = 0; j < count; j++) {
      rows.push({ cells: row, injected: new Uint8Array(cols) })
      row = rule30Step(row)
    }
    let clock = 0

    return {
      update(dt, _t, pointer) {
        clock += dt
        while (clock >= TICK) {
          clock -= TICK
          rows.shift()
          rows.push({
            cells: rule30Step(rows.at(-1)!.cells),
            injected: new Uint8Array(cols),
          })
        }
        if (pointer) {
          const newest = rows.at(-1)!
          const at = Math.floor(pointer.x / C)
          for (let i = at - 2; i <= at + 2; i++)
            if (i >= 0 && i < cols) newest.cells[i] = newest.injected[i] = 1
        }
      },

      draw(ctx, colours) {
        ctx.fillStyle = colours.faint
        ctx.fill(glyphPath(), 'evenodd')
        for (const accent of [false, true]) {
          ctx.beginPath()
          rows.forEach(({ cells, injected }, j) => {
            const newest = j === rows.length - 1
            for (let i = 0; i < cols; i++) {
              if (!cells[i] || !grid.mask[j * cols + i]) continue
              if ((newest || injected[i] === 1) !== accent) continue
              ctx.rect(i * C, j * C, C - 3, C - 3)
            }
          })
          ctx.fillStyle = accent ? colours.accent : colours.base
          ctx.fill()
        }
      },
    }
  },
}
