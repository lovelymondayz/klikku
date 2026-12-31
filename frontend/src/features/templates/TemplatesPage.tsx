import React, { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { api, apiError } from '../../lib/api'
import { toast } from '../../lib/toast'
import { useGet } from '../../lib/useGet'
import { plural, rupiah } from '../../lib/format'
import { Empty, LoadError, Loading, PageHeader } from '../../components/Page'
import PhotoStrip from '../../components/PhotoStrip'
import TemplateEditor from './TemplateEditor'

interface Template {
  id: string
  name: string
  photo_count: number
  price: number
  output_width: number
  output_height: number
}

const BLANK = { name: '', photo_count: 4, price: 0, output_width: 1200, output_height: 1800 }

const NUMBERS = [
  { key: 'photo_count', label: 'Photos', min: 1, max: 10 },
  { key: 'price', label: 'Price (Rp)', min: 0, max: undefined },
  { key: 'output_width', label: 'Width (px)', min: 1, max: undefined },
  { key: 'output_height', label: 'Height (px)', min: 1, max: undefined },
] as const

export default function TemplatesPage() {
  const { data: templates, loading, error, reload } = useGet<Template[]>('/templates')
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(BLANK)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/templates', { ...form, active: true })
      setShowForm(false)
      setForm(BLANK)
      toast.success('Template created')
      reload()
    } catch (err) {
      toast.error(apiError(err, 'The template was not created. Try again.'))
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this template?')) return
    try {
      await api.delete(`/templates/${id}`)
      toast.success('Template deleted')
      reload()
    } catch {
      toast.error('The template was not deleted. Try again.')
    }
  }

  if (editingId !== null) {
    return (
      <TemplateEditor
        templateId={editingId}
        onSave={() => {
          setEditingId(null)
          reload()
        }}
      />
    )
  }

  return (
    <div>
      <PageHeader
        title="Templates"
        description="The layouts people choose from at the booth."
        action={
          !showForm && (
            <button onClick={() => setShowForm(true)} className="btn-primary">
              <Plus size={20} strokeWidth={1.5} aria-hidden="true" /> New template
            </button>
          )
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="col-span-2 md:col-span-4">
            <label htmlFor="t-name" className="label">Name</label>
            <input id="t-name" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          {NUMBERS.map(({ key, label, min, max }) => (
            <div key={key}>
              <label htmlFor={`t-${key}`} className="label">{label}</label>
              <input id={`t-${key}`} type="number" min={min} max={max} className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: +e.target.value })} />
            </div>
          ))}
          <div className="col-span-2 flex flex-wrap gap-3 md:col-span-4">
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Creating' : 'Create template'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <Loading what="templates" />
      ) : error ? (
        <LoadError what="templates" message={error} onRetry={reload} />
      ) : !templates?.length ? (
        <Empty title="No templates yet">People need at least one layout to use the booth. Create the first one here.</Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => (
            <li key={t.id} className="card flex gap-5">
              <div className="flex w-20 shrink-0 items-start justify-center" aria-hidden="true">
                <PhotoStrip
                  frames={Array.from({ length: t.photo_count }, (_, i) => i + 1)}
                  direction={t.photo_count > 4 ? 'grid' : 'column'}
                  className={`text-xs ${t.photo_count > 1 && t.photo_count <= 4 ? 'w-14' : 'w-20'}`}
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <h2 className="break-words text-lg font-semibold">{t.name}</h2>
                <p className="mt-1">{plural(t.photo_count, 'photo')}, {t.price > 0 ? rupiah(t.price) : 'free'}</p>
                <p className="text-sm text-text-muted">{t.output_width} × {t.output_height} px</p>
                <div className="mt-auto flex items-center justify-between pt-4">
                  <button onClick={() => setEditingId(t.id)} className="btn-outline px-4">
                    <Pencil size={16} strokeWidth={1.5} aria-hidden="true" /> Edit
                  </button>
                  <button onClick={() => handleDelete(t.id)} aria-label={`Delete ${t.name}`} className="icon-btn hover:bg-danger-subtle hover:text-danger-strong">
                    <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
