import React, { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { api, apiError } from '../../lib/api'
import { toast } from '../../lib/toast'
import { useGet } from '../../lib/useGet'
import { day, statusLabel } from '../../lib/format'
import { Empty, LoadError, Loading, PageHeader, Status } from '../../components/Page'

interface Campaign {
  id: string
  name: string
  description: string
  start_date: string
  end_date: string
  status: string
}

const BLANK = { name: '', description: '', start_date: '', end_date: '', status: 'draft' }

export default function CampaignsPage() {
  const { data: campaigns, loading, error, reload } = useGet<Campaign[]>('/campaigns')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(BLANK)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/campaigns', {
        ...form,
        start_date: new Date(`${form.start_date}T00:00:00`).toISOString(),
        end_date: new Date(`${form.end_date}T23:59:59`).toISOString(),
      })
      setShowForm(false)
      setForm(BLANK)
      toast.success('Campaign created')
      reload()
    } catch (err) {
      toast.error(apiError(err, 'The campaign was not created. Try again.'))
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this campaign?')) return
    try {
      await api.delete(`/campaigns/${id}`)
      toast.success('Campaign deleted')
      reload()
    } catch {
      toast.error('The campaign was not deleted. Try again.')
    }
  }

  const add = (
    <button onClick={() => setShowForm(true)} className="btn-primary">
      <Plus size={20} strokeWidth={1.5} aria-hidden="true" /> New campaign
    </button>
  )

  return (
    <div>
      <PageHeader title="Campaigns" description="An event or period that a booth runs for." action={!showForm && add} />

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-6 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="c-name" className="label">Name</label>
            <input id="c-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="c-status" className="label">Status</label>
            <select id="c-status" className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="active">Active</option>
              <option value="ended">Ended</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="c-desc" className="label">Description (optional)</label>
            <input id="c-desc" className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div>
            <label htmlFor="c-start" className="label">First day</label>
            <input id="c-start" type="date" className="input" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="c-end" className="label">Last day</label>
            <input id="c-end" type="date" min={form.start_date} className="input" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} required />
          </div>
          <div className="flex flex-wrap gap-3 md:col-span-2">
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Creating' : 'Create campaign'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <Loading what="campaigns" />
      ) : error ? (
        <LoadError what="campaigns" message={error} onRetry={reload} />
      ) : !campaigns?.length ? (
        <Empty title="No campaigns yet">A booth needs a campaign before it can start sessions. Create one, then pick it under Devices.</Empty>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface shadow-sm">
          {campaigns.map((c) => (
            <li key={c.id} className="flex items-start gap-4 p-4 md:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="break-words text-lg font-semibold">{c.name}</h2>
                  <Status tone={c.status === 'active' ? 'good' : c.status === 'scheduled' ? 'wait' : 'off'}>{statusLabel(c.status)}</Status>
                </div>
                <p className="mt-1 text-text-muted">{day(c.start_date)} to {day(c.end_date)}</p>
                {c.description && <p className="mt-1">{c.description}</p>}
              </div>
              <button onClick={() => handleDelete(c.id)} aria-label={`Delete ${c.name}`} className="icon-btn hover:bg-danger-subtle hover:text-danger-strong">
                <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
