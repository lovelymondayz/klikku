import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { usePhotoboothStore, STEPS } from '../../../stores/photoboothStore'
import KioskShell from './KioskShell'

export default function EmailQRScreen() {
  const { setStep, sessionID, finalizeSession, sendEmail, downloadUrl } = usePhotoboothStore()
  const [preparing, setPreparing] = useState(!!sessionID)
  const [failure, setFailure] = useState('')
  const [email, setEmail] = useState('')
  const [mail, setMail] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')

  const prepare = async () => {
    setPreparing(true)
    const done = await finalizeSession()
    setFailure(done ? '' : usePhotoboothStore.getState().error || 'unknown')
    setPreparing(false)
  }

  useEffect(() => {
    if (sessionID && !downloadUrl) prepare()
    // Runs once per visit to this step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMail('sending')
    setMail((await sendEmail(email)) ? 'sent' : 'failed')
  }

  return (
    <KioskShell
      step={3}
      title={downloadUrl ? 'Take your photos with you' : preparing ? 'Putting your photos together' : 'Your photos'}
      footer={
        <button onClick={() => setStep(STEPS.PROMOTION)} disabled={preparing} className="btn-primary btn-kiosk w-full sm:w-auto">
          Finish
        </button>
      }
    >
      {preparing && (
        <p role="status" className="text-lg text-text-muted">
          This takes a few seconds.
        </p>
      )}

      {!sessionID && (
        <div className="card max-w-xl">
          <h2 className="text-xl font-semibold">These photos were not saved</h2>
          <p className="mt-2 text-text-muted">
            The booth had no session, so there is no download. The photos disappear when you finish.
          </p>
        </div>
      )}

      {sessionID && !preparing && !downloadUrl && (
        <div role="alert" className="card max-w-xl">
          <h2 className="text-xl font-semibold">The download is not ready</h2>
          <p className="mt-2 text-text-muted">
            Your photos were uploaded, but the booth could not put them together ({failure}). Give the staff this number:
          </p>
          <p className="mt-3 text-3xl font-semibold uppercase">{sessionID.slice(0, 8)}</p>
          <button onClick={prepare} className="btn-outline mt-6">
            Try again
          </button>
        </div>
      )}

      {downloadUrl && (
        <div className="grid animate-enter gap-6 md:grid-cols-2">
          <section className="card flex flex-col items-center text-center">
            <h2 className="text-xl font-semibold">Scan to download</h2>
            <p className="mt-1 text-text-muted">Point your phone camera at the code.</p>
            <div className="mt-6 rounded-sm border border-border bg-surface p-4">
              <QRCodeSVG value={downloadUrl} size={208} level="M" role="img" aria-label="QR code with the download link" />
            </div>
          </section>

          <section className="card">
            <h2 className="text-xl font-semibold">Or get it by email</h2>
            {mail === 'sent' ? (
              <p role="status" className="mt-4">
                Sent to <strong className="break-all font-semibold">{email}</strong>.
              </p>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="kiosk-email" className="label">
                    Email address
                  </label>
                  <input
                    id="kiosk-email"
                    type="email"
                    required
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="input min-h-14 text-lg"
                  />
                </div>
                {mail === 'failed' && (
                  <p role="alert" className="text-danger-strong">
                    The email was not sent. Check the address, or scan the code instead.
                  </p>
                )}
                <button type="submit" disabled={mail === 'sending'} className="btn-outline btn-kiosk w-full">
                  {mail === 'sending' ? 'Sending' : 'Send email'}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </KioskShell>
  )
}
