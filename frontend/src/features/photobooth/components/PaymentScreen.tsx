import { useState } from 'react'
import { ChevronRight, CreditCard, QrCode, Smartphone } from 'lucide-react'
import { usePhotoboothStore, STEPS } from '../../../stores/photoboothStore'
import { rupiah } from '../../../lib/format'
import KioskShell from './KioskShell'

const METHODS = [
  { id: 'qr', name: 'QRIS', detail: 'Scan with any e-wallet or banking app', icon: QrCode },
  { id: 'ewallet', name: 'E-wallet', detail: 'GoPay, OVO, DANA, LinkAja', icon: Smartphone },
  { id: 'card', name: 'Credit or debit card', detail: 'Visa, Mastercard, JCB', icon: CreditCard },
]

export default function PaymentScreen() {
  const { setStep, selectedTemplate, createSession, loading, error } = usePhotoboothStore()
  const [method, setMethod] = useState<string | null>(null)

  const choose = async (id: string) => {
    setMethod(id)
    if (await createSession()) setStep(STEPS.CAPTURE)
  }

  return (
    <KioskShell step={1} title="Choose how to pay" onBack={() => setStep(STEPS.TEMPLATE_SELECT)}>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card self-start lg:order-2">
          <p className="text-text-muted">{selectedTemplate?.name}</p>
          <p className="mt-1 text-3xl font-semibold">
            {selectedTemplate?.price ? rupiah(selectedTemplate.price) : 'Free'}
          </p>
          {/* No payment provider is connected yet; remove this line when one is. */}
          <p className="mt-4 border-t border-border pt-4 text-sm">
            Payment on this booth is not connected yet. You will not be charged.
          </p>
        </div>

        <div className="space-y-3 lg:col-span-2">
          {METHODS.map(({ id, name, detail, icon: Icon }) => (
            <button
              key={id}
              onClick={() => choose(id)}
              disabled={loading}
              className="flex min-h-20 w-full items-center gap-4 rounded-xl border border-border-strong bg-surface p-5 text-left shadow-sm transition-colors duration-fast hover:border-primary-ink hover:bg-primary-subtle disabled:cursor-wait"
            >
              <Icon size={28} strokeWidth={1.5} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">{name}</span>
                <span className="block text-text-muted">
                  {loading && method === id ? 'Starting your session' : detail}
                </span>
              </span>
              <ChevronRight size={20} strokeWidth={1.5} className="shrink-0 text-text-muted" aria-hidden="true" />
            </button>
          ))}

          {error && method && (
            <div role="alert" className="rounded-xl border border-danger bg-danger-subtle p-5">
              <h2 className="font-semibold">The booth could not start your session</h2>
              <p className="mt-1">Reason: {error}. Ask the staff, or take photos without saving them.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button onClick={() => choose(method)} className="btn-primary">
                  Try again
                </button>
                <button onClick={() => setStep(STEPS.CAPTURE)} className="btn-outline">
                  Continue without saving
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </KioskShell>
  )
}
