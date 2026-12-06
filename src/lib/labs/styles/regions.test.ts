import { afterEach, describe, expect, it, vi } from 'vitest'
import { rng } from '../glyph'
import { coloursFor } from '../palette'
import { installCanvasStubs, stubCanvas, stubContext } from '../stub-canvas'
import { regions } from './regions'

installCanvasStubs()
afterEach(() => vi.restoreAllMocks())

describe('regions', () => {
  it('works out each neuron’s direction once per frame, not once per cell', () => {
    const s = regions.create({ name: 'x', rng: rng('x'), canvas: stubCanvas })
    s.update(1 / 60, 0, { x: 2700, y: 900 })
    const cos = vi.spyOn(Math, 'cos')
    s.draw(stubContext(), coloursFor('light', 'teal'))
    expect(cos.mock.calls.length).toBeLessThan(100)
  })
})
