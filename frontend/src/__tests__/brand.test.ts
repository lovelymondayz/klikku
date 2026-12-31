import { describe, it, expect } from 'vitest'
import { brandVars } from '../lib/brand'

const lum = (triplet: string) => {
  const [r, g, b] = triplet.split(' ').map((v) => {
    const c = Number(v) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

describe('brandVars', () => {
  it('keeps the Klikku look for the old database default and for broken values', () => {
    expect(brandVars('#FF6B9D')).toEqual({})
    expect(brandVars('red')).toEqual({})
    expect(brandVars(null)).toEqual({})
  })

  it.each(['#ffd93d', '#000000', '#ffffff', '#1e90ff', '#808080', '#b3213a'])(
    'keeps text readable on the merchant colour %s',
    (color) => {
      const v = brandVars(color) as Record<string, string>
      for (const state of ['--c-primary', '--c-primary-hover', '--c-primary-active']) {
        expect(contrast(v['--c-on-primary'], v[state])).toBeGreaterThanOrEqual(4.5)
      }
      expect(contrast(v['--c-primary-ink'], v['--c-primary-subtle'])).toBeGreaterThanOrEqual(4.5)
      expect(contrast(v['--c-primary-ink'], '255 255 255')).toBeGreaterThanOrEqual(4.5)
    },
  )

  it('puts the merchant font over the default one', () => {
    expect((brandVars(null, "Play'fair") as Record<string, string>)['--font-display']).toBe("'Playfair'")
  })
})
