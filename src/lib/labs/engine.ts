import {
  clampDt,
  createRotation,
  FIXED_POINTER,
  ghostPointer,
  shouldAutoAdvance,
  TRANSITION_MS,
} from './control'
import { fitToWidth, PAD, rng, toLogo } from './glyph'
import { coloursFor, type Theme } from './palette'
import { styles } from './styles'
import type { Colours, Ctx, Pointer, StyleInstance } from './types'

export const SEED_NAME = 'Warwick AI Labs'

// How many engines are running; more than one means a page change leaked one
const loops = ((
  window as Window & { labsLoops?: { count: number } }
).labsLoops ??= {
  count: 0,
})

const MASK_LEVELS = 16
const MASK_CELL = 8 // css px per dissolve block
const GRAIN_CELL = 3 // css px per grain speckle
const GRAINS = 4

type Buffer = {
  canvas: OffscreenCanvas
  ctx: OffscreenCanvasRenderingContext2D
}
const buffer = (w: number, h: number): Buffer => {
  const canvas = new OffscreenCanvas(w, h)
  return { canvas, ctx: canvas.getContext('2d')! }
}

// Small canvases of random cells, scaled up when drawn
function cells(
  cols: number,
  rows: number,
  paint: (data: Uint8ClampedArray, i: number) => void,
) {
  const b = buffer(cols, rows)
  const img = b.ctx.createImageData(cols, rows)
  for (let i = 0; i < cols * rows; i++) paint(img.data, i * 4)
  b.ctx.putImageData(img, 0, 0)
  return b.canvas
}

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

export function startLabs(root: HTMLElement): () => void {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-labs-canvas]')!
  const nameEl = root.querySelector<HTMLElement>('[data-labs-name]')!
  const toggleEl = root.querySelector<HTMLElement>('[data-labs-toggle]')!
  const liveEl = root.querySelector<HTMLElement>('[data-labs-live]')!
  const ctx = canvas.getContext('2d')!
  const html = document.documentElement
  const abort = new AbortController()
  const on = { signal: abort.signal }

  const params = new URLSearchParams(location.search)
  const byId = new Map(styles.map((s) => [s.id, s]))
  const pinned = byId.has(params.get('style') ?? '')
  const debug = params.has('debug')
  const rotation = createRotation(
    styles.map((s) => s.id),
    Math.random,
    params.get('style'),
  )

  const instances = new Map<string, StyleInstance>()
  const instance = (id: string) => {
    let s = instances.get(id)
    if (!s) {
      s = byId.get(id)!.create({
        name: SEED_NAME,
        rng: rng(`${SEED_NAME}:${id}`),
        canvas: (w, h) => new OffscreenCanvas(w, h),
      })
      // Never draw a style before its first update
      if (reduced) settle(s)
      else s.update(0, t, shown)
      instances.set(id, s)
    }
    return s
  }
  const settle = (s: StyleInstance) => {
    for (let i = 0; i < 60; i++) s.update(1 / 60, i / 60, FIXED_POINTER)
  }

  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
  let reduced = motionQuery.matches
  let theme: Theme = html.dataset.theme === 'dark' ? 'dark' : 'light'
  let t = 0
  let shown: Pointer = ghostPointer(0) // what the style sees
  let currentId = rotation.current()
  let current = instance(currentId)
  let colours: Colours = coloursFor(theme, byId.get(currentId)!.accent)
  let shownFor = 0 // ms this style has spent animating on screen
  let pointer: Pointer | null = null // the real one, in logo units
  let pointerMovedAt = -Infinity
  let paused = false
  let visible = true
  let disposed = false
  let transition: { started: number } | null = null

  // Sizing and the buffers that depend on it
  let cssWidth = 0
  let dpr = 1
  let scale = 1 // logo units → css px
  let from = buffer(1, 1) // the outgoing frame, frozen
  let next = buffer(1, 1) // the incoming frame
  let grainBuf = buffer(1, 1)
  let masks: OffscreenCanvas[] = []
  let grains: OffscreenCanvas[] = []

  function resize(width: number) {
    if (width <= 0) return
    cssWidth = width
    dpr = Math.min(devicePixelRatio || 1, 2)
    const fit = fitToWidth(cssWidth)
    scale = fit.scale
    canvas.width = Math.round(cssWidth * dpr)
    canvas.height = Math.round(fit.height * dpr)
    from = buffer(canvas.width, canvas.height)
    next = buffer(canvas.width, canvas.height)
    grainBuf = buffer(canvas.width, canvas.height)
    const cols = Math.ceil(cssWidth / MASK_CELL)
    const rows = Math.ceil(fit.height / MASK_CELL)
    const order = Array.from({ length: cols * rows }, Math.random)
    masks = Array.from({ length: MASK_LEVELS }, (_, k) =>
      cells(
        cols,
        rows,
        (d, i) => (d[i + 3] = order[i / 4] < (k + 1) / MASK_LEVELS ? 255 : 0),
      ),
    )
    makeGrain()
    draw()
  }

  function makeGrain() {
    if (!masks.length) return // not sized yet; resize makes it
    const cols = Math.ceil(canvas.width / dpr / GRAIN_CELL)
    const rows = Math.ceil(canvas.height / dpr / GRAIN_CELL)
    const [r, g, b] = rgb(colours.base)
    grains = Array.from({ length: GRAINS }, () =>
      cells(cols, rows, (d, i) => {
        d[i] = r
        d[i + 1] = g
        d[i + 2] = b
        d[i + 3] = Math.random() < 0.5 ? Math.random() * 255 : 0
      }),
    )
  }

  function drawStyle(c: Ctx, s: StyleInstance) {
    c.imageSmoothingEnabled = true // the dissolve turns it off on this buffer
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, canvas.width, canvas.height)
    const k = scale * dpr
    c.setTransform(k, 0, 0, k, PAD * k, PAD * k)
    c.save()
    s.draw(c, colours)
    c.restore()
    c.setTransform(1, 0, 0, 1, 0, 0)
  }

  let frameTimes: number[] = []
  function draw(now = performance.now()) {
    const { width, height } = canvas
    if (!transition) return drawStyle(ctx, current)

    // Diffusion: the old frame dissolves into grain while the new one denoises out of it
    // rAF's timestamp can be a little before the click that started this
    const p = Math.min(
      1,
      Math.max(0, (now - transition.started) / TRANSITION_MS),
    )
    const mask = masks[Math.min(MASK_LEVELS - 1, Math.floor(p * MASK_LEVELS))]
    drawStyle(next.ctx, current)
    next.ctx.imageSmoothingEnabled = false
    next.ctx.globalCompositeOperation = 'destination-in'
    next.ctx.drawImage(mask, 0, 0, width, height)
    next.ctx.globalCompositeOperation = 'source-over'

    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(from.canvas, 0, 0)
    ctx.globalCompositeOperation = 'destination-out'
    ctx.drawImage(mask, 0, 0, width, height)
    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(next.canvas, 0, 0)

    const strength = Math.sin(Math.PI * p)
    const grain = grains[Math.floor(now / 50) % GRAINS]
    if (strength > 0.01 && grain) {
      const g = grainBuf.ctx
      g.clearRect(0, 0, width, height)
      g.drawImage(canvas, 0, 0)
      g.imageSmoothingEnabled = false
      g.globalCompositeOperation = 'source-in'
      g.drawImage(grain, 0, 0, width, height)
      g.globalCompositeOperation = 'source-over'
      ctx.globalAlpha = strength * 0.9
      ctx.drawImage(grainBuf.canvas, 0, 0)
      ctx.globalAlpha = strength * 0.2
      ctx.drawImage(grain, 0, 0, width, height)
      ctx.globalAlpha = 1
    }
    ctx.imageSmoothingEnabled = true
    if (p >= 1) transition = null
  }

  function showLabel() {
    const style = byId.get(currentId)!
    nameEl.textContent = style.name
    nameEl.title = style.caption
    canvas.setAttribute(
      'aria-label',
      `Warwick AI Labs logo, drawn as ${style.name}. ${style.caption}`,
    )
  }

  // Keep only the current style and its neighbours, preparing those when idle
  // and never mid-dissolve, where building one would cost it frames
  const idle = (cb: () => void) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(cb)
      : setTimeout(cb, 0)
  const neighbours = () => [currentId, rotation.peek(1), rotation.peek(-1)]
  function prepare() {
    const keep = neighbours()
    for (const id of instances.keys())
      if (!keep.includes(id)) instances.delete(id)
    // A newer dissolve schedules its own preparation
    setTimeout(
      () =>
        idle(() => {
          if (!disposed && !transition) neighbours().forEach(instance)
        }),
      transition ? TRANSITION_MS : 0,
    )
  }

  function go(by: 1 | -1) {
    if (!reduced && masks.length) {
      from.ctx.setTransform(1, 0, 0, 1, 0, 0)
      from.ctx.clearRect(0, 0, canvas.width, canvas.height)
      from.ctx.drawImage(canvas, 0, 0)
      transition = { started: performance.now() }
    }
    currentId = by > 0 ? rotation.next() : rotation.prev()
    current = instance(currentId)
    colours = coloursFor(theme, byId.get(currentId)!.accent)
    shownFor = 0
    showLabel()
    prepare()
    wake()
  }

  // The loop runs only while something on screen is moving
  let raf = 0
  let last = 0
  const animating = () =>
    visible &&
    !document.hidden &&
    (transition !== null || (!paused && !reduced))
  function wake() {
    if (disposed || raf) return
    if (!animating()) return draw()
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }
  function frame(now: number) {
    raf = 0
    const dt = clampDt((now - last) / 1000)
    last = now
    const started = performance.now()
    if (!paused && !reduced) {
      t += dt
      shownFor += dt * 1000
      const target = pointer ?? ghostPointer(t)
      const ease = pointer ? 1 : Math.min(1, dt * 2)
      shown = {
        x: shown.x + (target.x - shown.x) * ease,
        y: shown.y + (target.y - shown.y) * ease,
      }
      current.update(dt, t, shown)
      if (
        !transition &&
        shouldAutoAdvance({
          shownFor,
          idleFor: now - pointerMovedAt,
          paused,
          pinned,
          reducedMotion: reduced,
        })
      )
        return go(1)
    }
    draw(now)
    if (debug) showFrameTime(performance.now() - started)
    if (animating()) raf = requestAnimationFrame(frame)
  }

  function showFrameTime(ms: number) {
    frameTimes = [...frameTimes.slice(-59), ms]
    const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length
    ;(window as Window & { labsFrameMs?: number }).labsFrameMs = avg
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.font = `${12 * dpr}px monospace`
    ctx.fillStyle = colours.accent
    ctx.fillText(`${avg.toFixed(1)} ms`, 6 * dpr, 16 * dpr)
  }

  function restart() {
    cancelAnimationFrame(raf)
    raf = 0
    wake()
  }

  // Input
  let down: { x: number; y: number; at: number } | null = null
  canvas.addEventListener(
    'pointermove',
    (e) => {
      const rect = canvas.getBoundingClientRect()
      pointer = toLogo(e.clientX - rect.left, e.clientY - rect.top, scale)
      pointerMovedAt = performance.now()
    },
    on,
  )
  for (const type of ['pointerleave', 'pointercancel'])
    canvas.addEventListener(type, () => (pointer = null), on)
  canvas.addEventListener(
    'pointerdown',
    (e) => (down = { x: e.clientX, y: e.clientY, at: performance.now() }),
    on,
  )
  canvas.addEventListener(
    'pointerup',
    (e) => {
      const tap =
        down &&
        Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10 &&
        performance.now() - down.at < 300
      down = null
      if (tap) go(1)
    },
    on,
  )
  // Only the arrows announce the new style; auto-advance would be noise
  const step = (by: 1 | -1) => () => {
    go(by)
    liveEl.textContent = byId.get(currentId)!.name
  }
  root
    .querySelector('[data-labs-prev]')!
    .addEventListener('click', step(-1), on)
  root.querySelector('[data-labs-next]')!.addEventListener('click', step(1), on)
  toggleEl.addEventListener(
    'click',
    () => {
      paused = !paused
      root.toggleAttribute('data-paused', paused)
      toggleEl.setAttribute('aria-label', paused ? 'Play' : 'Pause')
      restart()
    },
    on,
  )
  motionQuery.addEventListener(
    'change',
    () => {
      reduced = motionQuery.matches
      if (reduced) instances.forEach(settle)
      restart()
    },
    on,
  )
  document.addEventListener('visibilitychange', restart, on)

  const resizer = new ResizeObserver(([entry]) =>
    resize(entry.contentRect.width),
  )
  resizer.observe(canvas)
  // Moving to a screen with another pixel density changes no css size, so
  // the ResizeObserver never sees it
  const watchDensity = () =>
    matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener(
      'change',
      () => {
        resize(cssWidth)
        watchDensity()
      },
      { once: true, signal: abort.signal },
    )
  watchDensity()
  const viewer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    restart()
  })
  viewer.observe(canvas)
  const themeWatcher = new MutationObserver(() => {
    theme = html.dataset.theme === 'dark' ? 'dark' : 'light'
    colours = coloursFor(theme, byId.get(currentId)!.accent)
    transition = null // its frozen outgoing frame is in the old theme
    makeGrain()
    draw()
  })
  themeWatcher.observe(html, {
    attributes: true,
    attributeFilter: ['data-theme'],
  })

  // Counted on window, as the router replaces <html>'s attributes on every page
  loops.count++
  showLabel()
  prepare()
  wake()

  return () => {
    disposed = true
    cancelAnimationFrame(raf)
    abort.abort()
    resizer.disconnect()
    viewer.disconnect()
    themeWatcher.disconnect()
    loops.count--
  }
}
