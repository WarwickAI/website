import { describe, expect, it } from 'vitest'
import { lifeStep } from './life'

const open = new Uint8Array(25).fill(1)
const at = (cells: Uint8Array) =>
  [...cells.keys()]
    .filter((i) => cells[i])
    .map((i) => [i % 5, Math.floor(i / 5)])

describe('lifeStep', () => {
  it('oscillates a blinker', () => {
    const horizontal = new Uint8Array(25)
    horizontal[11] = horizontal[12] = horizontal[13] = 1
    const vertical = lifeStep(horizontal, 5, 5, open)
    expect(at(vertical)).toEqual([
      [2, 1],
      [2, 2],
      [2, 3],
    ])
    expect(at(lifeStep(vertical, 5, 5, open))).toEqual(at(horizontal))
  })

  it('never brings a cell to life outside the letters', () => {
    const horizontal = new Uint8Array(25)
    horizontal[11] = horizontal[12] = horizontal[13] = 1
    const mask = open.slice()
    mask[7] = 0 // where the blinker would grow upwards
    expect(lifeStep(horizontal, 5, 5, mask)[7]).toBe(0)
  })
})
