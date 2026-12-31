import { Link, useNavigate } from 'react-router-dom'
import { Calendar, Image, Images, LayoutDashboard, Palette, Tablet } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import AppShell from '../../components/AppShell'

const navItems = [
  { path: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { path: '/dashboard/sessions', label: 'Sessions', icon: Images },
  { path: '/dashboard/templates', label: 'Templates', icon: Image },
  { path: '/dashboard/campaigns', label: 'Campaigns', icon: Calendar },
  { path: '/dashboard/devices', label: 'Devices', icon: Tablet },
  { path: '/dashboard/branding', label: 'Branding', icon: Palette },
]

export default function DashboardLayout() {
  const navigate = useNavigate()
  const { name, email, role, logout } = useAuthStore()

  return (
    <AppShell
      area="Merchant dashboard"
      items={navItems}
      onSignOut={() => {
        logout()
        navigate('/login')
      }}
      account={
        <>
          {(name || email) && (
            <div className="px-3 pb-2 text-sm">
              <p className="truncate font-semibold">{name || email}</p>
              {name && <p className="truncate text-text-muted">{email}</p>}
            </div>
          )}
          {role === 'SUPER_ADMIN' && (
            <Link to="/admin" className="flex min-h-11 items-center rounded-md px-3 text-text-muted hover:bg-surface-alt hover:text-text">
              Open admin
            </Link>
          )}
        </>
      }
    />
  )
}
