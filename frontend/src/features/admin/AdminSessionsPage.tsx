import { useGet } from '../../lib/useGet'
import { Empty, LoadError, Loading, PageHeader } from '../../components/Page'
import SessionRow, { type Session } from '../sessions/SessionRow'

export default function AdminSessionsPage() {
  const { data, loading, error, reload } = useGet<Session[]>('/admin/sessions')

  return (
    <div>
      <PageHeader title="All sessions" description="The 100 most recent, across all merchants." />
      {loading ? (
        <Loading what="sessions" />
      ) : error ? (
        <LoadError what="sessions" message={error} onRetry={reload} />
      ) : !data?.length ? (
        <Empty title="No sessions yet">No booth has been used so far.</Empty>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface shadow-sm">
          {data.map((s) => (
            <SessionRow key={s.id} session={s} />
          ))}
        </ul>
      )}
    </div>
  )
}
