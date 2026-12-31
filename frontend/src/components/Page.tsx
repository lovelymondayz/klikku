import type { ReactNode } from 'react'

export function PageHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 md:mb-8">
      <div>
        <h1 className="text-3xl font-semibold">{title}</h1>
        {description && <p className="mt-1 max-w-prose text-text-muted">{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function Loading({ what }: { what: string }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading {what}</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-20 animate-pulse rounded-xl bg-border" />
      ))}
    </div>
  )
}

export function LoadError({ what, message, onRetry }: { what: string; message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="card border-danger">
      <h2 className="font-semibold">Could not load {what}</h2>
      <p className="mt-1 text-text-muted">{message}</p>
      <button onClick={onRetry} className="btn-outline mt-4">
        Try again
      </button>
    </div>
  )
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="card">
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-prose text-text-muted">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

const TONES = {
  good: 'border-success-strong bg-success-subtle text-success-strong',
  wait: 'border-warning-strong bg-warning-subtle text-warning-strong',
  bad: 'border-danger-strong bg-danger-subtle text-danger-strong',
  off: 'border-border-strong bg-surface text-text-muted',
}

export function Status({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-semibold ${TONES[tone]}`}>
      {children}
    </span>
  )
}
