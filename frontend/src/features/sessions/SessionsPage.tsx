import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../lib/api'
import { Camera, Download, Eye, Trash2 } from 'lucide-react'

interface Session {
  id: string
  status: string
  payment_status: string
  email: string
  created_at: string
  final_image_url: string
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/sessions').then((res) => {
      setSessions(res.data.data || [])
      setLoading(false)
    })
  }, [])

  const handleDelete = async (id: string) => {
    if (confirm('Delete this session?')) {
      await api.delete(`/sessions/${id}`)
      setSessions(sessions.filter((s) => s.id !== id))
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-semibold mb-8">Sessions</h1>

      {loading ? (
        <p className="text-text-muted">Loading...</p>
      ) : sessions.length === 0 ? (
        <p className="text-text-muted">No sessions yet.</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <div key={s.id} className="card flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-surface-alt rounded-md flex items-center justify-center">
                  {s.final_image_url ? (
                    <img src={`/api/download/${s.id}`} alt="" className="w-full h-full object-cover rounded-md" />
                  ) : (
                    <Camera size={24} strokeWidth={1.5} className="text-text-subtle" aria-hidden="true" />
                  )}
                </div>
                <div>
                  <p className="font-medium">{s.id.slice(0, 8)}...</p>
                  <p className="text-sm text-text-muted">{new Date(s.created_at).toLocaleString()}</p>
                  <div className="flex gap-2 mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${s.status === 'COMPLETED' ? 'bg-success-subtle text-text' : 'bg-warning-subtle text-text'}`}>
                      {s.status}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${s.payment_status === 'PAID' ? 'bg-success-subtle text-text' : 'bg-surface-alt text-text-muted'}`}>
                      {s.payment_status}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => navigate(`/dashboard/sessions/${s.id}`)} className="p-2 hover:bg-surface-alt rounded-lg">
                  <Eye size={18} />
                </button>
                <button onClick={() => handleDelete(s.id)} className="p-2 text-danger hover:bg-danger-subtle rounded-lg">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
