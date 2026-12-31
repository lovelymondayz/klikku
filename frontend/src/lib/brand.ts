import type { CSSProperties } from 'react'

type RGB = [number, number, number]

/** The database default from before the rebrand. A merchant with this value never picked a colour. */
const OLD_DEFAULT = '#ff6b9d'
const INK: RGB = [30, 41, 59]
const WHITE: RGB = [255, 255, 255]

function parseHex(hex: string): RGB | null {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim())
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null
}

function luminance(rgb: RGB): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function mix(a: RGB, b: RGB, amount: number): RGB {
  return a.map((v, i) => Math.round(v + (b[i] - v) * amount)) as RGB
}

/**
 * CSS variables that put a merchant's branding over Klikku's own look.
 * Text on the colour, and the colour as text, are adjusted until they reach 4.5:1.
 */
export function brandVars(color?: string | null, font?: string | null): CSSProperties {
  const vars: Record<string, string> = {}
  let primary = color && color.toLowerCase() !== OLD_DEFAULT ? parseHex(color) : null

  if (primary) {
    const onPrimary = contrast(WHITE, primary) >= contrast(INK, primary) ? WHITE : INK
    // Mid-tones carry neither white nor dark text, so shift them until the text reads.
    while (contrast(onPrimary, primary) < 4.5) primary = mix(primary, onPrimary === WHITE ? [0, 0, 0] : WHITE, 0.05)
    // Move away from the text colour, so hover and press never lose contrast.
    const away: RGB = onPrimary === WHITE ? [0, 0, 0] : WHITE
    const subtle = mix(primary, WHITE, 0.92)
    let ink = primary
    while (contrast(ink, subtle) < 4.5) ink = mix(ink, [0, 0, 0], 0.08)

    vars['--c-primary'] = primary.join(' ')
    vars['--c-primary-hover'] = mix(primary, away, 0.14).join(' ')
    vars['--c-primary-active'] = mix(primary, away, 0.26).join(' ')
    vars['--c-primary-subtle'] = subtle.join(' ')
    vars['--c-primary-ink'] = ink.join(' ')
    vars['--c-on-primary'] = onPrimary.join(' ')
  }
  if (font) {
    vars['--font-display'] = `'${font.replace(/['"\\;]/g, '')}'`
    vars['--font-body'] = vars['--font-display']
  }
  return vars as CSSProperties
}
