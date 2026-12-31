import { Camera } from 'lucide-react'
import { usePhotoboothStore, STEPS } from '../../../stores/photoboothStore'
import Mark from '../../../components/Mark'
import PhotoStrip from '../../../components/PhotoStrip'

const FRAME = 'flex h-full w-full items-center justify-center font-display text-4xl font-semibold'

// What happens inside: three, two, one, photo.
const COUNTDOWN = [
  ...['3', '2', '1'].map((n) => (
    <span key={n} className={`${FRAME} bg-primary-subtle text-primary-ink`}>
      {n}
    </span>
  )),
  <span key="photo" className={`${FRAME} bg-text text-surface`}>
    <Camera size={40} strokeWidth={1.5} aria-label="Photo" />
  </span>,
]

function isImageAddress(url?: string | null): url is string {
  return !!url && /^(https?:\/\/|\/)/.test(url)
}

export default function AttractScreen() {
  const { setStep, merchantData } = usePhotoboothStore()
  const start = () => setStep(STEPS.TEMPLATE_SELECT)

  return (
    // The whole screen starts the booth; the button is there for keyboards and screen readers.
    <main
      onClick={start}
      className="on-primary-surface h-full cursor-pointer select-none overflow-hidden bg-primary text-on-primary"
    >
      <div className="mx-auto flex h-full max-w-6xl flex-col items-center gap-6 px-6 pb-8 landscape:flex-row landscape:justify-between landscape:px-12 landscape:pb-0">
        <PhotoStrip
          frames={COUNTDOWN}
          className="w-28 shrink-0 animate-enter border-t-0 pt-6 sm:w-40 landscape:order-2 landscape:w-40 landscape:self-start xl:landscape:w-48"
        />

        <div className="flex w-full flex-1 flex-col justify-between gap-6 text-center landscape:justify-center landscape:gap-10 landscape:text-left">
          <div>
            {isImageAddress(merchantData?.logo_url) ? (
              <img src={merchantData.logo_url} alt="" className="mx-auto mb-4 h-16 w-auto landscape:mx-0" />
            ) : null}
            <h1 className="break-words font-display text-4xl font-semibold md:text-kiosk">
              {merchantData?.business_name || 'Klikku'}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-lg md:text-xl landscape:mx-0">
              {merchantData?.welcome_message || 'Step in, pick a layout and pose.'}
            </p>
          </div>

          <div className="flex flex-col items-center gap-6 landscape:items-start">
            <button
              onClick={(e) => {
                e.stopPropagation()
                start()
              }}
              className="btn btn-kiosk w-full max-w-md bg-on-primary text-primary shadow-md"
            >
              Touch to start
            </button>
            <p className="flex items-center gap-2 text-sm">
              <Mark size={20} inverse /> Klikku photo booth
            </p>
          </div>
        </div>
      </div>
    </main>
  )
}
