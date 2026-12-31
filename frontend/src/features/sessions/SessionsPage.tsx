import { Link } from 'react-router-dom'
import { Eye, Trash2 } from 'lucide-react'
import { api } from '../../lib/api'
import { toast } from '../../lib/toast'
import { useGet } from '../../lib/useGet'
import { Empty, LoadError, Loading, PageHeader } from '../../components/Page'
import SessionRow, { type Session } from './SessionRow'

export default function SessionsPage() {
  const { data, setData, loading, error, reload } = useGet<Session[]>('/sessions')

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this session?')) return
    try {
      await api.delete(`/sessions/${id}`)
      setData((data || []).filter((s) => s.id !== id))
      toast.success('Session deleted')
    } catch {
      toast.error('The session was not deleted. Try again.')
    }
  }

  return (
    <div>
      <PageHeader title="Sessions" description="The 50 most recent visits to your booths." />
      {loading ? (
        <Loading what="sessions" />
      ) : error ? (
        <LoadError what="sessions" message={error} onRetry={reload} />
      ) : !data?.length ? (
        <Empty title="No sessions yet">Each time someone starts the booth, their session is listed here.</Empty>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface shadow-sm">
          {data.map((s) => (
            <SessionRow key={s.id} session={s}>
              <Link to={`/dashboard/sessions/${s.id}`} aria-label={`Open session ${s.id.slice(0, 8)}`} className="icon-btn">
                <Eye size={20} strokeWidth={1.5} aria-hidden="true" />
              </Link>
              <button onClick={() => handleDelete(s.id)} aria-label={`Delete session ${s.id.slice(0, 8)}`} className="icon-btn hover:bg-danger-subtle hover:text-danger-strong">
                <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </SessionRow>
          ))}
        </ul>
      )}
    </div>
  )
}
