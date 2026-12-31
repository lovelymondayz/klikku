import React, { useState } from 'react'
import { ExternalLink, Plus, Trash2 } from 'lucide-react'
import { api, apiError } from '../../lib/api'
import { toast } from '../../lib/toast'
import { useGet } from '../../lib/useGet'
import { dateTime, statusLabel } from '../../lib/format'
import { Empty, LoadError, Loading, PageHeader, Status } from '../../components/Page'

interface Device {
  id: string
  name: string
  device_token: string
  status: string
  current_campaign_id: string
  last_seen_at: string
}

interface Campaign {
  id: string
  name: string
}

const BLANK = { name: '', device_token: '', current_campaign_id: '' }

export default function DevicesPage() {
  const { data: devices, loading, error, reload } = useGet<Device[]>('/devices')
  const { data: campaigns } = useGet<Campaign[]>('/campaigns')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState(BLANK)
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const { data } = await api.post('/devices', { ...form, printer_config: {} })
      // Creating a device ignores the campaign, so store it with an update.
      if (form.current_campaign_id && data.id) {
        await api.put(`/devices/${data.id}`, { current_campaign_id: form.current_campaign_id })
      }
      setShowForm(false)
      setForm(BLANK)
      toast.success('Device added')
      reload()
    } catch (err) {
      toast.error(apiError(err, 'The device was not added. Try again.'))
    }
    setSaving(false)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this device?')) return
    try {
      await api.delete(`/devices/${id}`)
      toast.success('Device removed')
      reload()
    } catch {
      toast.error('The device was not removed. Try again.')
    }
  }

  const handleAssignCampaign = async (deviceId: string, campaignId: string) => {
    try {
      await api.put(`/devices/${deviceId}`, { current_campaign_id: campaignId })
      toast.success('Campaign saved')
    } catch {
      toast.error('The campaign was not saved. Try again.')
    }
    reload()
  }

  return (
    <div>
      <PageHeader
        title="Devices"
        description="Each tablet or computer that runs a booth, and the campaign it runs."
        action={
          !showForm && (
            <button onClick={() => setShowForm(true)} className="btn-primary">
              <Plus size={20} strokeWidth={1.5} aria-hidden="true" /> Add device
            </button>
          )
        }
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-6 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="d-name" className="label">Name</label>
            <input id="d-name" className="input" placeholder="Main store tablet" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label htmlFor="d-campaign" className="label">Campaign</label>
            <select id="d-campaign" className="input" value={form.current_campaign_id} onChange={(e) => setForm({ ...form, current_campaign_id: e.target.value })}>
              <option value="">Choose later</option>
              {(campaigns || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="d-token" className="label">Device token</label>
            <input id="d-token" className="input" aria-describedby="d-token-help" value={form.device_token} onChange={(e) => setForm({ ...form, device_token: e.target.value })} />
            <p id="d-token-help" className="mt-1.5 text-sm text-text-muted">Leave empty to have one made. It becomes part of the booth address.</p>
          </div>
          <div className="flex flex-wrap gap-3 md:col-span-2">
            <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Adding' : 'Add device'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {loading ? (
        <Loading what="devices" />
      ) : error ? (
        <LoadError what="devices" message={error} onRetry={reload} />
      ) : !devices?.length ? (
        <Empty title="No devices yet">Add the tablet or computer that stands in your booth. You then open its booth address there.</Empty>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {devices.map((d) => (
            <li key={d.id} className="card flex flex-col gap-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="break-words text-lg font-semibold">{d.name}</h2>
                  <p className="text-sm text-text-muted">Last seen {dateTime(d.last_seen_at)}</p>
                </div>
                <Status tone={d.status === 'online' ? 'good' : 'off'}>{statusLabel(d.status)}</Status>
              </div>
              <div>
                <label htmlFor={`campaign-${d.id}`} className="label">Campaign</label>
                <select id={`campaign-${d.id}`} className="input" value={d.current_campaign_id || ''} onChange={(e) => handleAssignCampaign(d.id, e.target.value)}>
                  <option value="" disabled>None yet</option>
                  {(campaigns || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
                <a href={`/photobooth/${d.device_token}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary-ink hover:underline">
                  Open booth <ExternalLink size={16} strokeWidth={1.5} aria-label="(opens in a new tab)" />
                </a>
                <button onClick={() => handleDelete(d.id)} aria-label={`Remove ${d.name}`} className="icon-btn hover:bg-danger-subtle hover:text-danger-strong">
                  <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
