import React, { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { Users, Camera, Image, Printer, Mail, DollarSign } from 'lucide-react'

interface Analytics {
  merchants: number
  active_devices: number
  total_sessions: number
  photos: number
  prints: number
  emails: number
  revenue: number
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/admin/analytics').then((res) => {
      setData(res.data.data)
      setLoading(false)
    })
  }, [])

  if (loading) return <p className="text-text-subtle">Loading...</p>

  const stats = [
    { label: 'Merchants', value: data?.merchants || 0, icon: Users },
    { label: 'Active Devices', value: data?.active_devices || 0, icon: Camera },
    { label: 'Sessions', value: data?.total_sessions || 0, icon: Camera },
    { label: 'Photos', value: data?.photos || 0, icon: Image },
    { label: 'Prints', value: data?.prints || 0, icon: Printer },
    { label: 'Emails', value: data?.emails || 0, icon: Mail },
    { label: 'Revenue', value: `Rp ${(data?.revenue || 0).toLocaleString()}`, icon: DollarSign },
  ]

  return (
    <div>
      <h1 className="text-3xl font-semibold mb-8">Platform Analytics</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="bg-surface rounded-xl border border-border shadow-sm p-6">
              <div className="w-12 h-12 bg-primary-subtle rounded-lg flex items-center justify-center mb-4">
                <Icon className="text-text" size={24} strokeWidth={1.5} aria-hidden="true" />
              </div>
              <p className="text-2xl font-semibold">{stat.value}</p>
              <p className="text-sm text-text-muted">{stat.label}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
