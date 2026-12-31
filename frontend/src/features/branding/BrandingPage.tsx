import React, { useEffect, useState } from 'react'
import { api, apiError } from '../../lib/api'
import { toast } from '../../lib/toast'
import { useGet } from '../../lib/useGet'
import { brandVars } from '../../lib/brand'
import { LoadError, Loading, PageHeader } from '../../components/Page'

interface BrandingData {
  business_name: string
  logo_url: string
  primary_color: string
  secondary_color: string
  font: string
  welcome_message: string
  idle_background_url: string
  email_design: Record<string, unknown>
  social_links: Record<string, unknown>
}

const COLORS = [
  { key: 'primary_color', label: 'Main colour', help: 'Background and buttons on the booth.' },
  { key: 'secondary_color', label: 'Second colour', help: 'Stored with your brand. The booth does not use it yet.' },
] as const

const isHex = (value?: string) => /^#[0-9a-f]{6}$/i.test(value || '')

export default function BrandingPage() {
  const { data, loading, error, reload } = useGet<BrandingData>('/branding')
  const [form, setForm] = useState<Partial<BrandingData>>({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (data) setForm(data)
  }, [data])

  const set = (patch: Partial<BrandingData>) => setForm((f) => ({ ...f, ...patch }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put('/branding', form)
      toast.success('Branding saved')
    } catch (err) {
      toast.error(apiError(err, 'The branding was not saved. Try again.'))
    }
    setSaving(false)
  }

  if (loading) return <Loading what="your branding" />
  if (error) return <LoadError what="your branding" message={error} onRetry={reload} />

  return (
    <div>
      <PageHeader title="Branding" description="How your booth greets people. The preview shows the start screen." />

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={handleSubmit} className="card space-y-5 lg:col-span-3">
          <div>
            <label htmlFor="b-name" className="label">Business name</label>
            <input id="b-name" className="input" value={form.business_name || ''} onChange={(e) => set({ business_name: e.target.value })} />
          </div>
          <div>
            <label htmlFor="b-welcome" className="label">Welcome message</label>
            <input id="b-welcome" className="input" value={form.welcome_message || ''} onChange={(e) => set({ welcome_message: e.target.value })} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {COLORS.map(({ key, label, help }) => (
              <div key={key}>
                <label htmlFor={`b-${key}`} className="label">{label}</label>
                <div className="flex gap-2">
                  <input type="color" aria-label={`Pick the ${label.toLowerCase()}`} className="color-input" value={isHex(form[key]) ? form[key] : '#b3213a'} onChange={(e) => set({ [key]: e.target.value })} />
                  <input id={`b-${key}`} className="input" pattern="#[0-9a-fA-F]{6}" title="A colour such as #B3213A" value={form[key] || ''} onChange={(e) => set({ [key]: e.target.value })} />
                </div>
                <p className="mt-1.5 text-sm text-text-muted">{help}</p>
              </div>
            ))}
          </div>
          <div>
            <label htmlFor="b-font" className="label">Font</label>
            <select id="b-font" className="input" value={form.font || ''} onChange={(e) => set({ font: e.target.value })}>
              <option value="">Default</option>
              <option value="Poppins">Poppins</option>
              <option value="Inter">Inter</option>
              <option value="Playfair Display">Playfair Display</option>
              <option value="Montserrat">Montserrat</option>
            </select>
            <p className="mt-1.5 text-sm text-text-muted">Used where the font is installed on the device.</p>
          </div>
          <div>
            <label htmlFor="b-logo" className="label">Logo address</label>
            <input id="b-logo" type="url" className="input" placeholder="https://" value={form.logo_url || ''} onChange={(e) => set({ logo_url: e.target.value })} />
            <p className="mt-1.5 text-sm text-text-muted">Link to an image that is already online. Uploading a file here is not possible yet.</p>
          </div>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? 'Saving' : 'Save branding'}
          </button>
        </form>

        <div className="lg:col-span-2" style={brandVars(form.primary_color, form.font)}>
          <div className="rounded-xl bg-primary p-6 text-center font-display text-on-primary lg:sticky lg:top-8">
            {/^https?:/.test(form.logo_url || '') && <img src={form.logo_url} alt="" className="mx-auto mb-4 h-12 w-auto" />}
            <p className="break-words text-3xl font-semibold">{form.business_name || 'Your business'}</p>
            <p className="mt-2">{form.welcome_message}</p>
            <p className="mt-8 rounded-full bg-on-primary px-6 py-3 font-semibold text-primary">Touch to start</p>
          </div>
        </div>
      </div>
    </div>
  )
}
