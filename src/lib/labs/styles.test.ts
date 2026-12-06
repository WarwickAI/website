import { describe, expect, it } from 'vitest'
import { FIXED_POINTER } from './control'
import { rng } from './glyph'
import { coloursFor } from './palette'
import { styles } from './styles'
import { installCanvasStubs, stubCanvas, stubContext } from './stub-canvas'

const EXPECTED_IDS = [
  'network',
  'patches',
  'maze',
  'kmeans',
  'activation',
  'rule30',
  'bfs',
  'contour',
  'surface',
  'mesh',
  'regions',
  'kdtree',
  'tokens',
  'binary',
  'symbols',
  'code',
  'clusters',
  'boundary',
  'flow',
  'dropout',
  'signal',
  'heads',
  'blocks',
  'life',
  'flocking',
  'attention',
]

installCanvasStubs()

describe('labs styles', () => {
  it('lists exactly the expected styles, once each', () => {
    expect(styles.map((s) => s.id)).toEqual(EXPECTED_IDS)
  })

  it.each(EXPECTED_IDS)('%s has a name and a caption', (id) => {
    const style = styles.find((s) => s.id === id)!
    expect(style.name).not.toBe('')
    expect(style.caption).not.toBe('')
    expect(style.caption.length).toBeLessThanOrEqual(80)
  })

  it.each(EXPECTED_IDS)(
    '%s survives being created, updated and drawn',
    (id) => {
      const style = styles.find((s) => s.id === id)!
      const s = style.create({
        name: 'Warwick AI Labs',
        rng: rng(`Warwick AI Labs:${id}`),
        canvas: stubCanvas,
      })
      s.update(1 / 60, 0, null)
      s.update(1 / 60, 1 / 60, FIXED_POINTER)
      s.update(30, 5, { x: -500, y: -500 }) // tab was hidden; pointer off the logo
      s.draw(stubContext(), coloursFor('light', style.accent))
      s.draw(stubContext(), coloursFor('dark', style.accent))
    },
  )
})
