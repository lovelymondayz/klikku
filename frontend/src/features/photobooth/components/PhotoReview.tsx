import { usePhotoboothStore, STEPS } from '../../../stores/photoboothStore'
import KioskShell from './KioskShell'

export default function PhotoReview() {
  const { setStep, capturedPhotos, sessionID, capturePhotos, loading, error } = usePhotoboothStore()

  const keep = async () => {
    // Without a session (the booth said so at payment) there is nowhere to upload to.
    if (!sessionID || (await capturePhotos())) setStep(STEPS.EMAIL_QR)
  }

  return (
    <KioskShell
      step={2}
      title="Keep these?"
      footer={
        <>
          <button onClick={() => setStep(STEPS.CAPTURE)} disabled={loading} className="btn-outline btn-kiosk">
            Take them again
          </button>
          <button onClick={keep} disabled={loading || capturedPhotos.length === 0} className="btn-primary btn-kiosk">
            {loading ? 'Uploading your photos' : error ? 'Try the upload again' : 'Keep these photos'}
          </button>
        </>
      }
    >
      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-danger bg-danger-subtle p-4">
          The upload failed: {error}. Your photos are still here.
        </p>
      )}
      <ul
        className={`mx-auto grid w-full animate-enter gap-2 rounded-sm border border-border bg-surface p-2 shadow-md ${
          capturedPhotos.length === 1 ? 'max-w-3xl' : 'max-w-4xl grid-cols-2'
        }`}
      >
        {capturedPhotos.map((photo, i) => (
          <li key={i}>
            <img src={photo} alt={`Photo ${i + 1}`} className="aspect-video w-full object-cover" />
          </li>
        ))}
      </ul>
    </KioskShell>
  )
}
