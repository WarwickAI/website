import type { Ctx, StyleEnv } from './types'

// Each character drawn once into a strip, then copied with drawImage, which
// is far cheaper than hundreds of fillText calls a frame
export function textAtlas(
  chars: string,
  font: string,
  colour: string,
  canvas: StyleEnv['canvas'],
) {
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 16)
  const list = [...chars]
  const cell = Math.ceil(size * 1.4)
  const strip = canvas(cell * list.length, cell)
  const c = strip.getContext('2d')!
  c.font = font
  c.fillStyle = colour
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  list.forEach((ch, i) => c.fillText(ch, i * cell + cell / 2, cell / 2))
  const index = new Map(list.map((ch, i) => [ch, i]))

  return {
    // (x, y) is the character's centre
    draw(ctx: Ctx, char: string, x: number, y: number, scale = 1) {
      const i = index.get(char)
      if (i === undefined) return
      const s = cell * scale
      ctx.drawImage(strip, i * cell, 0, cell, cell, x - s / 2, y - s / 2, s, s)
    },
  }
}

// One atlas per colour, built on first use (colours change with the theme)
export function atlases(
  chars: string,
  font: string,
  canvas: StyleEnv['canvas'],
) {
  const cache = new Map<string, ReturnType<typeof textAtlas>>()
  return (colour: string) => {
    let a = cache.get(colour)
    if (!a) cache.set(colour, (a = textAtlas(chars, font, colour, canvas)))
    return a
  }
}
