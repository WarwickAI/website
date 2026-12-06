// Test-only stand-ins for the canvas APIs that don't exist in Node
import type { Ctx } from './types'

export type StubContext = Ctx & { calls: [string, unknown[]][] }

export function stubContext(): StubContext {
  const calls: [string, unknown[]][] = []
  const props: Record<string | symbol, unknown> = { calls }
  const special: Record<string, (...args: number[]) => unknown> = {
    measureText: () => ({
      width: 10,
      actualBoundingBoxAscent: 8,
      actualBoundingBoxDescent: 2,
    }),
    getImageData: (_x, _y, w, h) => imageData(w, h),
    createImageData: (w, h) => imageData(w, h),
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    createPattern: () => ({ setTransform() {} }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  }
  return new Proxy(props, {
    get(target, key) {
      if (key in target) return target[key]
      if (typeof key !== 'string') return undefined
      return (...args: number[]) => {
        calls.push([key, args])
        return special[key]?.(...args)
      }
    },
    set(target, key, value) {
      target[key] = value
      return true
    },
  }) as unknown as StubContext
}

const imageData = (w: number, h: number) => ({
  width: w,
  height: h,
  data: new Uint8ClampedArray(Math.max(0, w * h * 4)),
})

export const stubCanvas = (w: number, h: number) =>
  ({
    width: w,
    height: h,
    getContext: () => stubContext(),
  }) as unknown as OffscreenCanvas

export function installCanvasStubs() {
  const g = globalThis as Record<string, unknown>
  g.Path2D ??= class {
    moveTo() {}
    lineTo() {}
    closePath() {}
    rect() {}
    arc() {}
    addPath() {}
  }
}
