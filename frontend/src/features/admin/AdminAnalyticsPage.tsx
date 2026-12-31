import { useGet } from '../../lib/useGet'
import { plural, rupiah } from '../../lib/format'
import { LoadError, Loading, PageHeader } from '../../components/Page'
import CountStrip from '../../components/CountStrip'

interface Analytics {
  merchants: number
  active_devices: number
  total_sessions: number
  photos: number
  prints: number
  emails: number
  revenue: number
}

export default function AdminAnalyticsPage() {
  const { data, loading, error, reload } = useGet<Analytics>('/admin/analytics')

  if (loading) return <Loading what="the totals" />
  if (error || !data) return <LoadError what="the totals" message={error || ''} onRetry={reload} />

  return (
    <div>
      <PageHeader title="Totals" description="Everything on the platform since the start." />
      <CountStrip
        counts={[
          { label: 'Sessions', value: data.total_sessions },
          { label: 'Photos', value: data.photos },
          { label: 'Print jobs', value: data.prints },
          { label: 'Emails', value: data.emails },
        ]}
      />
      <dl className="mt-8 divide-y divide-border rounded-xl border border-border bg-surface shadow-sm">
        {[
          ['Merchants', plural(data.merchants, 'merchant')],
          ['Devices marked online', plural(data.active_devices, 'device')],
          ['Payments recorded', rupiah(data.revenue)],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 p-4 md:p-5">
            <dt className="text-text-muted">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
