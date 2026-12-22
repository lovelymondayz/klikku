import React from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import { LayoutDashboard, Calendar, Image, Camera, Palette, Cpu, LogOut } from 'lucide-react'

const navItems = [
  { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { path: '/dashboard/campaigns', label: 'Campaigns', icon: Calendar },
  { path: '/dashboard/templates', label: 'Templates', icon: Image },
  { path: '/dashboard/sessions', label: 'Sessions', icon: Camera },
  { path: '/dashboard/branding', label: 'Branding', icon: Palette },
  { path: '/dashboard/devices', label: 'Devices', icon: Cpu },
]

export default function DashboardLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const { name, email, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-bg flex">
      {/* Sidebar */}
      <aside className="w-64 bg-surface border-r border-border flex flex-col">
        <div className="p-6 border-b border-border">
          <h1 className="text-2xl font-display font-semibold text-primary-active">
            Klikku
          </h1>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = location.pathname === item.path
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                  active
                    ? 'bg-primary-subtle text-text font-semibold'
                    : 'text-text-muted hover:bg-surface-alt'
                }`}
              >
                <Icon size={20} />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-text font-semibold">
              {name?.[0] || email?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{name || 'User'}</p>
              <p className="text-xs text-text-muted truncate">{email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-4 py-2 text-sm text-text-muted hover:bg-surface-alt rounded-md transition"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
