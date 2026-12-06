import { describe, expect, it } from 'vitest'
import { inside, rng } from '../glyph'
import { buildMaze, solve } from './maze'

const maze = buildMaze(56, rng('x'))
const keys = [...maze.links.keys()]
const centre = (key: string) => {
  const [i, j] = key.split(',').map(Number)
  return [(i + 0.5) * maze.cell, (j + 0.5) * maze.cell] as const
}

describe('buildMaze', () => {
  it('only uses cells inside the letters', () => {
    expect(keys.length).toBeGreaterThan(100)
    for (const key of keys) expect(inside(...centre(key))).toBe(true)
  })

  it('has no loops', () => {
    let edges = 0
    for (const linked of maze.links.values()) edges += linked.length
    const regions = new Set(maze.goalOf.values()).size
    expect(regions).toBeGreaterThan(1)
    expect(edges / 2).toBe(keys.length - regions)
  })
})

describe('solve', () => {
  it('solves from any cell to the goal of its own region', () => {
    for (const key of keys.filter(
      (_, i) => i % Math.ceil(keys.length / 20) === 0,
    )) {
      const path = solve(maze, key)
      expect(path[0]).toBe(key)
      expect(path.at(-1)).toBe(maze.goalOf.get(key))
      for (let k = 1; k < path.length; k++)
        expect(maze.links.get(path[k - 1])).toContain(path[k])
    }
  })

  it('returns no path from outside the maze', () => {
    expect(solve(maze, '-1,-1')).toEqual([])
  })
})
