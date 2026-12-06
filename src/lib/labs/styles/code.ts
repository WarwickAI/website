import { glyphPath, H, PAD, W } from '../glyph'
import type { Pointer, Style } from '../types'

const SIZE = 64
const LINE = 74
const SPEED = 40
const FONT = `600 ${SIZE}px ui-monospace, Menlo, monospace`
const KEYWORDS = ['loss', 'backward', 'step']
const LINES = [
  'for step, batch in enumerate(loader):',
  'logits = model(batch.x)',
  'loss = F.cross_entropy(logits, batch.y)',
  'loss.backward()',
  'optimizer.step()',
  'optimizer.zero_grad()',
  'x = F.relu(self.fc1(x))',
  'attn = softmax(q @ k.T / sqrt(d))',
  'torch.manual_seed(42)',
  'grads = jax.grad(loss_fn)(params)',
  'with torch.no_grad():',
  'return x + self.mlp(self.ln(x))',
]

export const code: Style = {
  id: 'code',
  name: 'Training loop',
  caption:
    'The letters cut out of an ML training loop. Point at a line to read it.',
  accent: 'pink',
  create({ rng }) {
    const rows: {
      y: number
      text: string
      start: number
      dir: number
      hits: number[][]
    }[] = []
    for (let y = 0; y < H; y += LINE) {
      let text = ''
      while (text.length < 200)
        text += LINES[Math.floor(rng() * LINES.length)] + '  '
      // Keyword positions as [index, length]
      const hits: number[][] = []
      for (const word of KEYWORDS)
        for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1))
          hits.push([i, word.length])
      rows.push({
        y,
        text,
        start: -rng() * 400,
        dir: rows.length % 2 ? 1 : -1,
        hits,
      })
    }
    let time = 0
    let pointer: Pointer | null = null

    return {
      update(_dt, t, p) {
        time = t
        pointer = p
      },

      draw(ctx, colours) {
        ctx.save()
        ctx.clip(glyphPath(), 'evenodd')
        ctx.font = FONT
        ctx.textBaseline = 'middle'
        const cw = ctx.measureText('M').width
        for (const row of rows) {
          const width = row.text.length * cw
          let x =
            ((((row.start + row.dir * SPEED * time) % width) + width) % width) -
            width
          const y = row.y + LINE / 2
          if (pointer && pointer.y >= row.y && pointer.y < row.y + LINE) {
            ctx.fillStyle = colours.faint
            ctx.fillRect(-PAD, row.y, W + 2 * PAD, LINE)
          }
          for (; x < W; x += width) {
            ctx.fillStyle = colours.base
            ctx.fillText(row.text, x, y)
            ctx.fillStyle = colours.accent
            for (const [i, n] of row.hits)
              ctx.fillText(row.text.slice(i, i + n), x + i * cw, y)
          }
        }
        ctx.restore()
      },
    }
  },
}
