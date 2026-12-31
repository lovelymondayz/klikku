/** Klikku's mark: a photo strip of three frames with the lens as the fourth. */
export default function Mark({ size = 32, inverse = false }: { size?: number; inverse?: boolean }) {
  const ground = inverse ? 'fill-on-primary' : 'fill-primary'
  const paper = inverse ? 'fill-primary' : 'fill-on-primary'
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
      <rect width="32" height="32" rx="7" className={ground} />
      <rect x="10" y="3" width="12" height="26" rx="1.5" className={paper} />
      <rect x="12" y="5" width="8" height="4.75" className={ground} />
      <rect x="12" y="10.75" width="8" height="4.75" className={ground} />
      <rect x="12" y="16.5" width="8" height="4.75" className={ground} />
      <circle cx="16" cy="25" r="1.9" className={ground} />
    </svg>
  )
}
