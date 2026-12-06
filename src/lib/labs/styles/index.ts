import type { Style } from '../types'
import { activation } from './activation'
import { attention } from './attention'
import { bfs } from './bfs'
import { binary } from './binary'
import { blocks } from './blocks'
import { boundary } from './boundary'
import { clusters } from './clusters'
import { code } from './code'
import { contour } from './contour'
import { dropout } from './dropout'
import { flocking } from './flocking'
import { flow } from './flow'
import { heads } from './heads'
import { kdtree } from './kdtree'
import { life } from './life'
import { kmeans } from './kmeans'
import { maze } from './maze'
import { mesh } from './mesh'
import { network } from './network'
import { patches } from './patches'
import { regions } from './regions'
import { rule30 } from './rule30'
import { signal } from './signal'
import { surface } from './surface'
import { symbols } from './symbols'
import { tokens } from './tokens'

export const styles: Style[] = [
  network,
  patches,
  maze,
  kmeans,
  activation,
  rule30,
  bfs,
  contour,
  surface,
  mesh,
  regions,
  kdtree,
  tokens,
  binary,
  symbols,
  code,
  clusters,
  boundary,
  flow,
  dropout,
  signal,
  heads,
  blocks,
  life,
  flocking,
  attention,
]
