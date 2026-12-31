import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'
import { usePhotoboothStore } from '../../../stores/photoboothStore'

const STEP_NAMES = ['Choose', 'Pay', 'Pose', 'Collect']

interface KioskShellProps {
  /** 0 to 3: which of the four frames is being exposed now. */
  step: number
  title: string
  onBack?: () => void
  backLabel?: string
  footer?: ReactNode
  children: ReactNode
}

/** Frame around every step after the start screen. The header strip has one frame per step of the visit. */
export default function KioskShell({ step, title, onBack, backLabel = 'Back', footer, children }: KioskShellProps) {
  const merchant = usePhotoboothStore((s) => s.merchantData?.business_name)

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-4 border-b border-border bg-surface px-4 py-3 md:px-8">
        {onBack && (
          <button onClick={onBack} aria-label={backLabel} className="icon-btn border border-border-strong">
            <ArrowLeft size={20} strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}
        <ol className="flex gap-1 rounded-sm bg-text p-1" aria-label="Progress">
          {STEP_NAMES.map((name, i) => (
            <li
              key={name}
              aria-current={i === step ? 'step' : undefined}
              className={`h-6 w-8 ${i < step ? 'bg-surface' : i === step ? 'bg-primary' : 'bg-text-muted'}`}
            >
              <span className="sr-only">{name}</span>
            </li>
          ))}
        </ol>
        <p className="text-sm text-text-muted">
          Step {step + 1} of 4<span className="hidden sm:inline">, {STEP_NAMES[step].toLowerCase()}</span>
        </p>
        <p className="ml-auto hidden truncate text-sm font-semibold sm:block">{merchant}</p>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-6xl flex-col px-4 py-6 md:px-8 md:py-8">
          <h1 className="mb-6 font-display text-3xl font-semibold md:text-4xl">{title}</h1>
          {children}
        </div>
      </main>

      {footer && (
        <footer className="border-t border-border bg-surface py-4">
          <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 md:px-8 sm:flex-row sm:justify-end">{footer}</div>
        </footer>
      )}
    </div>
  )
}
