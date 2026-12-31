import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff } from 'lucide-react'
import { usePhotoboothStore, STEPS } from '../../../stores/photoboothStore'
import PhotoStrip from '../../../components/PhotoStrip'
import KioskShell from './KioskShell'

const COUNT_FROM = 3
const NEXT_SHOT_DELAY_MS = 700

export default function CameraCapture() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const timerRef = useRef<number>()
  const {
    setStep,
    selectedTemplate,
    capturedPhotos,
    addCapturedPhoto,
    clearCapturedPhotos,
    countdown,
    setCountdown,
    triggerFlash,
    isFlashing,
  } = usePhotoboothStore()

  const [counting, setCounting] = useState(false)
  const [ready, setReady] = useState(false)
  const [cameraError, setCameraError] = useState(false)

  const total = selectedTemplate?.photo_count || 4
  const shot = capturedPhotos.length

  const startCamera = useCallback(async () => {
    setCameraError(false)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch {
      setCameraError(true)
    }
  }, [])

  useEffect(() => {
    clearCapturedPhotos()
    startCamera()
    return () => {
      window.clearInterval(timerRef.current)
      window.clearTimeout(timerRef.current)
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [startCamera, clearCapturedPhotos])

  const takePhoto = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!video?.videoWidth || !canvas || !ctx) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    // Mirrored, so the photo matches what people saw on the screen.
    ctx.translate(canvas.width, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    addCapturedPhoto(canvas.toDataURL('image/jpeg', 0.9))
  }

  const runCountdown = () => {
    setCounting(true)
    let count = COUNT_FROM
    setCountdown(count)
    timerRef.current = window.setInterval(() => {
      count--
      setCountdown(count)
      if (count > 0) return

      window.clearInterval(timerRef.current)
      takePhoto()
      triggerFlash()
      const last = usePhotoboothStore.getState().capturedPhotos.length >= total
      timerRef.current = window.setTimeout(() => {
        setCounting(false)
        if (last) setStep(STEPS.PHOTO_REVIEW)
      }, NEXT_SHOT_DELAY_MS)
    }, 1000)
  }

  const frames = Array.from({ length: total }, (_, i) =>
    capturedPhotos[i] ? (
      <img key={i} src={capturedPhotos[i]} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
    ) : (
      i + 1
    ),
  )

  return (
    <KioskShell
      step={2}
      title={shot < total ? `Photo ${shot + 1} of ${total}` : 'All photos taken'}
      onBack={() => setStep(STEPS.PAYMENT)}
      footer={
        <button
          onClick={runCountdown}
          disabled={counting || !ready || cameraError}
          className="btn-primary btn-kiosk w-full"
        >
          <Camera size={24} strokeWidth={1.5} aria-hidden="true" />
          {counting ? 'Look at the camera' : shot === 0 ? 'Take the first photo' : 'Take the next photo'}
        </button>
      }
    >
      <div className="flex flex-1 flex-col gap-4 landscape:flex-row">
        <div className="relative flex min-h-48 flex-1 items-center justify-center overflow-hidden rounded-lg bg-text">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            onLoadedMetadata={() => setReady(true)}
            className="absolute inset-0 h-full w-full -scale-x-100 object-contain"
          />
          <canvas ref={canvasRef} className="hidden" />

          {counting && countdown > 0 && (
            <div
              role="status"
              className="absolute left-1/2 top-3 -translate-x-1/2 rounded-xl bg-primary px-8 font-display text-count font-semibold text-on-primary"
            >
              {countdown}
            </div>
          )}

          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-surface transition-opacity duration-fast ${
              isFlashing ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {cameraError && (
            <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-surface-alt p-6 text-center">
              <CameraOff size={40} strokeWidth={1.5} aria-hidden="true" />
              <div>
                <h2 className="text-xl font-semibold">The camera is not available</h2>
                <p className="mt-1">Check that it is plugged in and that this browser may use it.</p>
              </div>
              <button onClick={startCamera} className="btn-outline">
                Try the camera again
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto landscape:w-32 landscape:overflow-visible">
          <PhotoStrip
            frames={frames}
            current={shot}
            direction="row"
            className="min-w-full landscape:min-w-0 landscape:flex-col [&>li]:min-w-14"
          />
        </div>
      </div>
    </KioskShell>
  )
}
