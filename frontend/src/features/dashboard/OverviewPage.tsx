import { Link } from 'react-router-dom'
import { useGet } from '../../lib/useGet'
import { dateTime, rupiah } from '../../lib/format'
import { Empty, LoadError, Loading, PageHeader, Status } from '../../components/Page'
import CountStrip from '../../components/CountStrip'
import SessionRow, { type Session } from '../sessions/SessionRow'

interface Totals {
  sessions: number
  photos: number
  prints: number
  emails: number
  revenue: number
}

interface Device {
  id: string
  name: string
  status: string
  last_seen_at: string | null
}

export default function OverviewPage() {
  const totals = useGet<Totals>('/analytics/overview')
  const sessions = useGet<Session[]>('/sessions')
  const devices = useGet<Device[]>('/devices')

  return (
    <div>
      <PageHeader title="Overview" />

      {totals.loading ? (
        <Loading what="your totals" />
      ) : totals.error || !totals.data ? (
        <LoadError what="your totals" message={totals.error || ''} onRetry={totals.reload} />
      ) : (
        <section aria-label="Totals so far">
          <CountStrip
            counts={[
              { label: 'Sessions', value: totals.data.sessions },
              { label: 'Photos', value: totals.data.photos },
              { label: 'Print jobs', value: totals.data.prints },
              { label: 'Emails', value: totals.data.emails },
            ]}
          />
          <p className="mt-3 text-text-muted">
            Payments recorded so far: <strong className="font-semibold text-text">{rupiah(totals.data.revenue)}</strong>
          </p>
        </section>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Latest sessions</h2>
            <Link to="/dashboard/sessions" className="inline-flex min-h-11 items-center font-semibold text-primary-ink hover:underline">
              All sessions
            </Link>
          </div>
          {sessions.loading ? (
            <Loading what="sessions" />
          ) : sessions.error ? (
            <LoadError what="sessions" message={sessions.error} onRetry={sessions.reload} />
          ) : sessions.data?.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
              {sessions.data.slice(0, 5).map((s) => (
                <SessionRow key={s.id} session={s} />
              ))}
            </ul>
          ) : (
            <Empty title="No sessions yet">They appear here as soon as someone starts the booth.</Empty>
          )}
        </section>

        <section>
          <div className="mb-3 flex min-h-11 items-center">
            <h2 className="text-xl font-semibold">Booths</h2>
          </div>
          {devices.loading ? (
            <Loading what="booths" />
          ) : devices.error ? (
            <LoadError what="booths" message={devices.error} onRetry={devices.reload} />
          ) : devices.data?.length ? (
            <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
              {devices.data.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{d.name}</p>
                    <p className="text-sm text-text-muted">Last seen {dateTime(d.last_seen_at)}</p>
                  </div>
                  <Status tone={d.status === 'online' ? 'good' : 'off'}>{d.status}</Status>
                </li>
              ))}
            </ul>
          ) : (
            <Empty
              title="No booths yet"
              action={
                <Link to="/dashboard/devices" className="btn-outline">
                  Add a device
                </Link>
              }
            >
              Register the tablet or computer that runs your booth.
            </Empty>
          )}
        </section>
      </div>
    </div>
  )
}
