import { describe, expect, it } from 'vitest'
import { rule30Step } from './rule30'

describe('rule30Step', () => {
  it('steps Rule 30', () => {
    expect([...rule30Step(Uint8Array.from([0, 0, 1, 0, 0]))]).toEqual([
      0, 1, 1, 1, 0,
    ])
    expect([...rule30Step(Uint8Array.from([0, 1, 1, 1, 0]))]).toEqual([
      1, 1, 0, 0, 1,
    ])
  })

  it('wraps around the edges, so no edge leaks a pattern in', () => {
    expect([...rule30Step(Uint8Array.from([1, 0, 0, 0, 0]))]).toEqual([
      1, 1, 0, 0, 1,
    ])
  })
})
