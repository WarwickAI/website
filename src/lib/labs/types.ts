export interface Pointer {
  x: number
  y: number
}

export type AccentName = 'coral' | 'teal' | 'amber' | 'blue' | 'pink'

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export interface Colours {
  background: string
  base: string
  faint: string
  shades: string[] // 5 tints of base, faintest against the background first
  accent: string // this style's accent
  accents: string[] // all accents (embedding clusters only)
}

export interface StyleEnv {
  name: string
  rng: () => number
  canvas(w: number, h: number): OffscreenCanvas
}

export interface StyleInstance {
  update(dt: number, t: number, pointer: Pointer | null): void // seconds
  draw(ctx: Ctx, colours: Colours): void
}

export interface Style {
  id: string
  name: string
  caption: string
  accent: AccentName
  create(env: StyleEnv): StyleInstance
}
