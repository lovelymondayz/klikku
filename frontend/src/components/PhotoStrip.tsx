import type { ReactNode } from 'react'

interface PhotoStripProps {
  /** One entry per frame: a photo URL, any content, or null for a frame still to be filled. */
  frames: ReactNode[]
  direction?: 'column' | 'row' | 'grid'
  /** Index of the frame being filled now. */
  current?: number
  className?: string
}

const LAYOUT = { column: 'flex flex-col', row: 'flex flex-row', grid: 'grid grid-cols-2' }

/** The strip of paper a photo booth hands out. Klikku's signature: it shows layouts, progress and counts. */
export default function PhotoStrip({ frames, direction = 'column', current, className = '' }: PhotoStripProps) {
  return (
    <ol
      className={`gap-1.5 rounded-sm border border-border bg-surface p-1.5 shadow-md ${LAYOUT[direction]} ${className}`}
    >
      {frames.map((frame, i) => (
        <li
          key={i}
          aria-current={i === current ? 'step' : undefined}
          className={`flex aspect-frame w-full min-w-0 items-center justify-center overflow-hidden bg-surface-alt text-text ${
            i === current ? 'outline outline-2 outline-primary-ink' : ''
          }`}
        >
          {frame}
        </li>
      ))}
    </ol>
  )
}
