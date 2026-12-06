import { H, inside, noise, PAD, W } from '../glyph'
import type { Pointer, Style } from '../types'

const A = 260 // plateau height
const ROW = 55
const STEP = 24

export const surface: Style = {
  id: 'surface',
  name: 'Surface plot',
  caption:
    'The letters rise from a 3D surface. Drop a ball on it with your cursor.',
  accent: 'amber',
  create({ rng }) {
    const n = noise(rng, 600)
    // A crisp plateau: the share of 9 nearby points inside the letters
    const mesa = (x: number, y: number) => {
      let c = 0
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) c += +inside(x + a * 30, y + b * 30)
      return c / 9
    }
    const ys: number[] = []
    for (let y = 0; y <= H; y += ROW) ys.push(y)
    const xs: number[] = []
    for (let x = -PAD; x <= W + PAD; x += STEP) xs.push(x)
    const plateau = ys.map((y) => Float32Array.from(xs, (x) => mesa(x, y)))
    const baseY = (y: number) => A * 0.9 + (y * (H - A * 0.9)) / H

    let time = 0
    let pointer: Pointer | null = null
    const bump = (x: number, y: number) =>
      pointer
        ? 120 *
          Math.exp(
            -((x - pointer.x) ** 2 + (y - pointer.y) ** 2) / (2 * 200 ** 2),
          )
        : 0
    const terrain = (x: number, y: number) =>
      (n(x + 40 * time, y) - 0.5) * 50 + bump(x, y)
    const height = (x: number, y: number) => mesa(x, y) * A + terrain(x, y)

    let lines: Float32Array[] = []
    let dropped: Pointer | null = null
    let ball: { x: number; y: number; vx: number; vy: number } | null = null

    return {
      update(dt, t, p) {
        time = t
        pointer = p
        lines = ys.map((y, r) =>
          Float32Array.from(
            xs,
            (x, c) => baseY(y) - plateau[r][c] * A - terrain(x, y),
          ),
        )

        // Gradient descent: a ball dropped at the cursor rolls downhill
        if (
          p &&
          (!dropped || Math.hypot(p.x - dropped.x, p.y - dropped.y) > 60)
        ) {
          dropped = { ...p }
          ball = { x: p.x, y: p.y, vx: 0, vy: 0 }
        }
        if (ball) {
          const e = 20
          const gx =
            (height(ball.x + e, ball.y) - height(ball.x - e, ball.y)) / (2 * e)
          const gy =
            (height(ball.x, ball.y + e) - height(ball.x, ball.y - e)) / (2 * e)
          const damping = Math.pow(0.1, dt)
          ball.vx = ball.vx * damping - gx * 3000 * dt
          ball.vy = ball.vy * damping - gy * 3000 * dt
          ball.x = Math.min(Math.max(ball.x + ball.vx * dt, 0), W)
          ball.y = Math.min(Math.max(ball.y + ball.vy * dt, 0), H)
        }
      },

      draw(ctx, colours) {
        ctx.lineJoin = 'round'
        // Back to front, each row hiding what's behind it
        for (const line of lines) {
          ctx.beginPath()
          xs.forEach((x, c) =>
            c ? ctx.lineTo(x, line[c]) : ctx.moveTo(x, line[c]),
          )
          ctx.lineTo(W + PAD, H + PAD)
          ctx.lineTo(-PAD, H + PAD)
          ctx.closePath()
          ctx.fillStyle = colours.background
          ctx.fill()
          ctx.beginPath()
          xs.forEach((x, c) =>
            c ? ctx.lineTo(x, line[c]) : ctx.moveTo(x, line[c]),
          )
          ctx.strokeStyle = colours.base
          ctx.lineWidth = 8
          ctx.stroke()
        }
        if (ball) {
          const y = baseY(ball.y) - height(ball.x, ball.y)
          ctx.beginPath()
          ctx.arc(ball.x, y - 20, 26, 0, Math.PI * 2)
          ctx.fillStyle = colours.accent
          ctx.fill()
        }
      },
    }
  },
}
