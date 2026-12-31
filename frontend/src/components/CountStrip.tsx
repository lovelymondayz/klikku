import PhotoStrip from './PhotoStrip'

/** Four totals on one photo strip, in the order a visit produces them. */
export default function CountStrip({ counts }: { counts: { label: string; value: number }[] }) {
  return (
    <PhotoStrip
      direction="grid"
      className="w-full sm:grid-cols-4"
      frames={counts.map(({ label, value }) => (
        <span key={label} className="px-1 text-center text-text">
          <span className="block text-3xl font-semibold md:text-4xl">{value.toLocaleString()}</span>
          <span className="block text-sm">{label}</span>
        </span>
      ))}
    />
  )
}
