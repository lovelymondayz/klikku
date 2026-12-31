import { useToastStore } from '../lib/toast'

const colors = {
  success: 'border-success-strong bg-success-subtle',
  error: 'border-danger-strong bg-danger-subtle',
  info: 'border-border-strong bg-surface',
} as const

export default function Toaster() {
  const toasts = useToastStore((s) => s.toasts)
  return (
    <div className="fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-80" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`${colors[t.type]} animate-enter rounded-lg border px-4 py-3 text-sm shadow-md`}>
          {t.message}
        </div>
      ))}
    </div>
  )
}
