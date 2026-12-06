import type { AccentName, Colours } from './types'

export type Theme = 'light' | 'dark'

interface Palette {
  background: string
  base: string
  faint: string
  shades: string[]
  accents: Record<AccentName, string>
}

export const palettes: Record<Theme, Palette> = {
  light: {
    background: '#ffffff',
    base: '#6D60C1',
    faint: '#6D60C126',
    shades: ['#C9C1F2', '#B7ADEB', '#9C8FE3', '#8276D0', '#5D4FB8'],
    accents: {
      coral: '#D0563B',
      teal: '#1F8F82',
      amber: '#B7791F',
      blue: '#3B7BD4',
      pink: '#C2449B',
    },
  },
  dark: {
    background: '#0a0a0a',
    base: '#8F84D6',
    faint: '#8F84D626',
    shades: ['#3A3360', '#4F468A', '#6D60C1', '#8F84D6', '#B7ADEB'],
    accents: {
      coral: '#F08A6E',
      teal: '#4CC7B6',
      amber: '#F0B44C',
      blue: '#6FA8F0',
      pink: '#E57BC4',
    },
  },
}

export function coloursFor(theme: Theme, accent: AccentName): Colours {
  const p = palettes[theme]
  return { ...p, accent: p.accents[accent], accents: Object.values(p.accents) }
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
