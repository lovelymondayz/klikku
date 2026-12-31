import { useEffect, useState } from 'react'
import { api, apiError } from '../../lib/api'
import { ArrowLeft, Link2, Mail, Printer, RefreshCw, Trash2 } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { toast } from '../../lib/toast'
import { dateTime, plural, statusLabel } from '../../lib/format'
import { Empty, Loading, PageHeader, Status } from '../../components/Page'

interface Session {
  id: string
  status: string
  payment_status: string
  email: string
  final_image_url: string
  created_at: string
  completed_at: string
}

interface Photo {
  id: string
  original_url: string
  position: number
}

interface PrintJob {
  id: string
  session_id?: string
  status: string
  print_type: string
  copies: number
  printer_name: string
  error_message: string
  created_at: string
  printed_at: string
}

export default function SessionDetailPage() {
  const [session, setSession] = useState<Session | null>(null)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [printJobs, setPrintJobs] = useState<PrintJob[]>([])
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)

  const { id } = useParams()

  const fetchSession = () => {
    api.get(`/sessions/${id}/detail`).then((res) => {
      const data = res.data.data
      setSession(data.session)
      setPhotos(data.photos || [])
    }).catch(() => setSession(null)).finally(() => setLoading(false))
  }

  const fetchPrintJobs = () => {
    api.get(`/print-jobs?session_id=${id}`).then((res) => {
      // The backend returns every job of the merchant, so keep this session's only.
      setPrintJobs((res.data.data || []).filter((job: PrintJob) => !job.session_id || job.session_id === id))
    }).catch(() => {})
  }

  useEffect(() => {
    fetchSession()
    fetchPrintJobs()
  }, [])

  const handleGenerateLink = async () => {
    setDownloading(true)
    try {
      const res = await api.post(`/sessions/${id}/generate-link`)
      const downloadUrl = res.data.data.download_url
      await navigator.clipboard.writeText(downloadUrl)
      toast.success('Link copied. It works for 24 hours.')
    } catch (err) {
      toast.error(apiError(err, 'The link was not created. Try again.'))
    }
    setDownloading(false)
  }

  const handleSendEmail = async () => {
    setSendingEmail(true)
    try {
      await api.post(`/sessions/${id}/send-email`)
      toast.success('Email sent')
    } catch (err) {
      toast.error(apiError(err, 'The email was not sent. Try again.'))
    }
    setSendingEmail(false)
  }

  const handleReprint = async () => {
    try {
      await api.post(`/sessions/${id}/reprint`)
      toast.success('Print job added to the queue')
      fetchPrintJobs()
    } catch (err) {
      toast.error(apiError(err, 'The print job was not added. Try again.'))
    }
  }

  const handleAutoPrint = async () => {
    try {
      await api.post(`/sessions/${id}/auto-print`)
      toast.success('Print job added to the queue')
      fetchPrintJobs()
    } catch (err) {
      toast.error(apiError(err, 'The print job was not added. Try again.'))
    }
  }

  const handleDelete = async () => {
    if (confirm('Delete this session?')) {
      await api.delete(`/sessions/${id}`)
      window.location.href = '/dashboard/sessions'
    }
  }

  if (loading) return <Loading what="this session" />
  if (!session) {
    return (
      <Empty
        title="Session not found"
        action={
          <Link to="/dashboard/sessions" className="btn-outline">
            All sessions
          </Link>
        }
      >
        It may have been deleted.
      </Empty>
    )
  }

  const ready = !!session.final_image_url
  const facts: [string, string][] = [
    ['Status', statusLabel(session.status)],
    ['Payment', statusLabel(session.payment_status)],
    ['Email', session.email || 'Not given'],
    ['Started', dateTime(session.created_at)],
    ['Photos', String(photos.length)],
  ]

  return (
    <div>
      <Link to="/dashboard/sessions" className="mb-2 inline-flex min-h-11 items-center gap-2 text-text-muted hover:text-text">
        <ArrowLeft size={20} strokeWidth={1.5} aria-hidden="true" /> All sessions
      </Link>
      <PageHeader title={`Session ${session.id.slice(0, 8).toUpperCase()}`} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex min-h-64 items-center justify-center rounded-xl border border-border bg-surface-alt p-4 md:p-8 lg:col-span-2">
          {ready ? (
            <img src={`/api/download/${session.id}`} alt="Finished photo" className="max-h-screen max-w-full rounded-sm shadow-md" />
          ) : (
            <p className="max-w-xs text-center">The finished photo is not ready. Links, email and printing work once it is.</p>
          )}
        </div>

        <div className="space-y-6">
          <section className="card space-y-3">
            <h2 className="text-lg font-semibold">Send or print</h2>
            <button onClick={handleGenerateLink} disabled={downloading || !ready} className="btn-primary w-full">
              <Link2 size={20} strokeWidth={1.5} aria-hidden="true" /> {downloading ? 'Creating the link' : 'Copy 24-hour link'}
            </button>
            <button onClick={handleSendEmail} disabled={sendingEmail || !ready} className="btn-outline w-full">
              <Mail size={20} strokeWidth={1.5} aria-hidden="true" /> {sendingEmail ? 'Sending' : 'Send email'}
            </button>
            <button onClick={handleAutoPrint} disabled={!ready} className="btn-outline w-full">
              <Printer size={20} strokeWidth={1.5} aria-hidden="true" /> Print
            </button>
            <button onClick={handleReprint} disabled={!ready} className="btn-outline w-full">
              <RefreshCw size={20} strokeWidth={1.5} aria-hidden="true" /> Print again
            </button>
          </section>

          <section className="card">
            <h2 className="text-lg font-semibold">Details</h2>
            <dl className="mt-3 divide-y divide-border">
              {facts.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-2">
                  <dt className="text-text-muted">{label}</dt>
                  <dd className="min-w-0 break-words text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {printJobs.length > 0 && (
            <section className="card">
              <h2 className="text-lg font-semibold">Print jobs</h2>
              <ul className="mt-3 divide-y divide-border">
                {printJobs.map((job) => (
                  <li key={job.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <p className="font-semibold">
                        {job.print_type}, {plural(job.copies, 'copy', 'copies')}
                      </p>
                      <p className="text-sm text-text-muted">{job.error_message || job.printer_name}</p>
                    </div>
                    <Status tone={job.status === 'PRINT_COMPLETE' ? 'good' : job.status === 'PRINTER_ERROR' ? 'bad' : 'wait'}>
                      {statusLabel(job.status)}
                    </Status>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <button onClick={handleDelete} className="btn-danger w-full">
            <Trash2 size={20} strokeWidth={1.5} aria-hidden="true" /> Delete session
          </button>
        </div>
      </div>
    </div>
  )
}
