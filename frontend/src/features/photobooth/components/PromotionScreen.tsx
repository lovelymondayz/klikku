import { useEffect } from 'react'
import { usePhotoboothStore } from '../../../stores/photoboothStore'
import PhotoStrip from '../../../components/PhotoStrip'

const RESET_SECONDS = 30

/** Closing screen. Resets the booth, which also drops this customer's photos from memory. */
export default function PromotionScreen() {
  const { reset, merchantData, capturedPhotos } = usePhotoboothStore()

  useEffect(() => {
    const timer = window.setTimeout(reset, RESET_SECONDS * 1000)
    return () => window.clearTimeout(timer)
  }, [reset])

  return (
    <main className="on-primary-surface h-full overflow-y-auto bg-primary text-on-primary">
      <div className="mx-auto flex min-h-full max-w-6xl flex-col items-center justify-center gap-8 px-6 py-8 landscape:flex-row landscape:justify-between landscape:px-12">
        <div className="text-center landscape:text-left">
          <h1 className="font-display text-4xl font-semibold md:text-kiosk">Thanks for coming by</h1>
          <p className="mt-3 text-lg md:text-xl">
            {merchantData?.business_name || 'Klikku'} is ready for the next people in line.
          </p>
          <button onClick={reset} className="btn btn-kiosk mt-8 bg-on-primary text-primary shadow-md">
            New session
          </button>
          <p className="mt-6 text-sm">This screen resets after {RESET_SECONDS} seconds.</p>
        </div>
        {capturedPhotos.length > 0 && (
          <PhotoStrip
            className="w-28 shrink-0 animate-enter sm:w-40"
            frames={capturedPhotos.slice(0, 4).map((photo, i) => (
              <img key={i} src={photo} alt="" className="h-full w-full object-cover" />
            ))}
          />
        )}
      </div>
    </main>
  )
}
