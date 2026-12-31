# DESIGN.md: Klikku

Inherits the fleet design system (`/root/hermes/meta/DESIGN.md`). This file records the project's identity and overrides.

## Identity (2026-12-31)

- **Subject:** a photo booth: the curtain, the countdown, the strip of paper that comes out.
- **Signature:** the photo strip (`src/components/PhotoStrip.tsx`). It counts 3, 2, 1, photo on the start screen, shows each layout with its real number of frames, fills up while people pose, marks the four steps of a visit in the kiosk header, and holds the four totals in the dashboard (`CountStrip.tsx`).
- **Mark:** a strip of three frames with the lens as the fourth (`src/components/Mark.tsx`, `public/favicon.svg`).
- **Type:** Inter variable, self-hosted in `public/fonts` (OFL). Weights 400 and 600. No request to Google Fonts.
- **Voice:** short instructions, one action per screen. Do not promise a print, an email or a payment before the backend confirms it.

## Token overrides

| Token | Value |
|---|---|
| `primary` | `#B3213A` booth-curtain red |
| `primary-hover` | `#96192F` |
| `primary-active` | `#7C1427` |
| `primary-subtle` | `#FBF1F3` |
| `primary-ink` | `#B3213A`, the primary used as text or border |
| `on-primary` | `#FFFFFF`, text on the primary |
| `success-strong`, `warning-strong`, `danger-strong` | `#15803D`, `#B45309`, `#B91C1C`: status colours as text. The fleet status colours fail AA as text |
| `text-kiosk` | 3rem / 3.25rem: headline on the start and closing screens, read from a distance |
| `text-count` | 8rem: the countdown, read from about two metres |
| `aspect-frame` | 4 / 3, one frame of the strip |

Buttons are pills (`rounded-full`), kept from before the rebrand and used for every button. Inputs use `md`.

## Merchant branding

The primary tokens are CSS variables (`--c-primary` and so on), as are `--font-display` and `--font-body`. `brandVars()` in `src/lib/brand.ts` sets them on the kiosk root from the merchant's record, so the merchant's colour replaces the red everywhere in the kiosk. The dashboard and admin area keep Klikku's own colours.

- Text on the merchant colour switches between white and ink. Mid-tones and the ink variant are shifted until they reach 4.5:1 (`src/__tests__/brand.test.ts`).
- `#ff6b9d`, the database default from before the rebrand, counts as "no colour chosen".
- The attract endpoint does not return `font` yet. The kiosk applies it as soon as it does.

## Contrast (computed)

| Pair | Ratio |
|---|---|
| white on primary | 6.57:1 |
| white on primary-hover | 8.48:1 |
| primary on primary-subtle | 5.94:1 |
| primary on bg | 6.28:1 |
| text-muted on bg | 4.55:1 |
| text-muted on surface | 4.76:1 |
| danger-strong on danger-subtle | 5.91:1 |
| success-strong on success-subtle | 4.79:1 |
| warning-strong on warning-subtle | 4.84:1 |

`text-muted` on `surface-alt` is 4.34:1 and fails, so empty frames use `text`. `text-subtle` is not used for text.

## Motion

One entrance (`animate-enter`, 480ms, 8px): the strip on the start and closing screens, the finished photos, toasts. One camera flash per photo, 120ms fade. No loops apart from loading skeletons. Reduced motion turns movement off.
