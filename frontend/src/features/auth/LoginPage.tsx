import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import { apiError } from '../../lib/api'
import Mark from '../../components/Mark'
import PhotoStrip from '../../components/PhotoStrip'

const STRIP = ['3', '2', '1', <Camera key="photo" size={32} strokeWidth={1.5} aria-hidden="true" />]

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const login = useAuthStore((s) => s.login)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err: unknown) {
      setError(apiError(err, 'Sign-in failed. Try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-full flex-col md:flex-row">
      <div className="flex items-center justify-between gap-6 bg-primary px-6 py-6 text-on-primary md:w-2/5 md:items-start md:px-10 md:py-0">
        <div className="md:py-10">
          <Mark size={40} inverse />
          <h1 className="mt-4 text-4xl font-semibold">Klikku</h1>
          <p className="mt-2 max-w-xs">Run your photo booth: layouts, devices and every session in one place.</p>
        </div>
        <PhotoStrip frames={STRIP} className="hidden w-32 shrink-0 border-t-0 pt-6 text-3xl font-semibold lg:flex" />
      </div>

      <div className="flex flex-1 items-start justify-center px-6 py-10 md:items-center">
        <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-5">
          <h2 className="text-2xl font-semibold">Sign in</h2>
          {error && (
            <p role="alert" className="rounded-md border border-danger-strong bg-danger-subtle p-3 text-sm text-danger-strong">
              {error === 'invalid credentials' ? 'That email and password do not match.' : error}
            </p>
          )}
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="input" required />
          </div>
          <div>
            <label htmlFor="password" className="label">Password</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" required />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Signing in' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  )
}
