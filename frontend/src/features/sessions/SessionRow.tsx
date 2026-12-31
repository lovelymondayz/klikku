import type { ReactNode } from 'react'
import { Status } from '../../components/Page'
import { dateTime, statusLabel } from '../../lib/format'

export interface Session {
  id: string
  status: string
  payment_status: string
  email: string
  final_image_url: string
  created_at: string
  completed_at?: string | null
  business_name?: string
}

/** One session as a list row: picture or empty frame, number, time and state. */
export default function SessionRow({ session: s, children }: { session: Session; children?: ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
      <div className="flex aspect-frame w-20 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border bg-surface-alt text-xs text-text">
        {s.final_image_url ? (
          <img src={`/api/download/${s.id}`} alt="" loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <span className="px-1 text-center">No photo</span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-semibold uppercase">{s.id.slice(0, 8)}</p>
        <p className="text-sm text-text-muted">
          {s.business_name ? `${s.business_name}, ` : ''}
          {dateTime(s.created_at)}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          <Status tone={s.status === 'COMPLETED' ? 'good' : 'wait'}>{statusLabel(s.status)}</Status>
          <Status tone={s.payment_status === 'PAID' ? 'good' : 'off'}>Payment {s.payment_status.toLowerCase()}</Status>
        </div>
      </div>
      {children && <div className="flex items-center gap-1">{children}</div>}
    </li>
  )
}
