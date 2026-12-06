import { describe, expect, it } from 'vitest'
import { bfsDistances } from './bfs'

describe('bfsDistances', () => {
  it('measures BFS distance along open cells', () => {
    const d = bfsDistances(new Set(['0,0', '1,0', '2,0', '4,0']), '0,0')
    expect(d.get('0,0')).toBe(0)
    expect(d.get('1,0')).toBe(1)
    expect(d.get('2,0')).toBe(2)
    expect(d.has('3,0')).toBe(false)
    expect(d.has('4,0')).toBe(false) // walled off
  })
})
