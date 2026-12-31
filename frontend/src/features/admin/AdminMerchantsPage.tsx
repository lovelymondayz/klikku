import React, { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { api, apiError } from '../../lib/api'
import { toast } from '../../lib/toast'
import { useGet } from '../../lib/useGet'
import { day, statusLabel } from '../../lib/format'
import { Empty, LoadError, Loading, PageHeader, Status } from '../../components/Page'

interface Merchant {
  id: string
  business_name: string
  slug: string
  subscription_status: string
  created_at: string
}

const BLANK = { business_name: '', admin_email: '', admin_password: '', admin_name: '' }

const FIELDS = [
  { key: 'business_name', label: 'Business name', type: 'text', required: true },
  { key: 'admin_name', label: 'Admin name (optional)', type: 'text', required: false },
  { key: 'admin_email', label: 'Admin email', type: 'email', required: true },
  { key: 'admin_password', label: 'Admin password, at least 6 characters', type: 'password', required: true },
] as const

const toSlug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export default function AdminMerchantsPage() {
  const { data: merchants, loading, error, reload } = useGet<Merchant[]>('/admin/merchants')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(BLANK)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/admin/merchants', { ...form, slug: toSlug(form.business_name) })
      setShowForm(false)
      setForm(BLANK)
      toast.success('Merchant created')
      reload()
    } catch (err) {
      toast.error(apiError(err, 'The merchant was not created. Try again.'))
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this merchant? This cannot be undone.')) return
    try {
      await api.delete(`/admin/merchants/${id}`)
      toast.success('Merchant deleted')
      reload()
    } catch {
      toast.error('The merchant was not deleted. Try again.')
    }
  }

  return (
    <div>
      <PageHeader
        title="Merchants"
        action={
          !showForm && (
            <button onClick={() => setShowForm(true)} className="btn-primary">
              <Plus size={20} strokeWidth={1.5} aria-hidden="true" /> Add merchant
            </button>
          )
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-6 grid gap-4 md:grid-cols-2">
          {FIELDS.map(({ key, label, type, required }) => (
            <div key={key}>
              <label htmlFor={`m-${key}`} className="label">{label}</label>
              <input
                id={`m-${key}`}
                type={type}
                required={required}
                minLength={type === 'password' ? 6 : undefined}
                autoComplete={type === 'password' ? 'new-password' : 'off'}
                className="input"
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </div>
          ))}
          <div className="flex flex-wrap gap-3 md:col-span-2">
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Creating' : 'Create merchant'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <Loading what="merchants" />
      ) : error ? (
        <LoadError what="merchants" message={error} onRetry={reload} />
      ) : !merchants?.length ? (
        <Empty title="No merchants yet">Add one with an admin account so they can sign in.</Empty>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface shadow-sm">
          {merchants.map((m) => (
            <li key={m.id} className="flex items-center gap-4 p-4 md:p-5">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="break-words text-lg font-semibold">{m.business_name}</h2>
                  <Status tone={m.subscription_status === 'active' ? 'good' : 'bad'}>{statusLabel(m.subscription_status)}</Status>
                </div>
                <p className="mt-1 text-sm text-text-muted">{m.slug}, since {day(m.created_at)}</p>
              </div>
              <button onClick={() => handleDelete(m.id)} aria-label={`Delete ${m.business_name}`} className="icon-btn hover:bg-danger-subtle hover:text-danger-strong">
                <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
