import { Link, useNavigate } from 'react-router-dom'
import { BarChart3, Images, Store } from 'lucide-react'
import { useAuthStore } from '../../stores/authStore'
import AppShell from '../../components/AppShell'

const navItems = [
  { path: '/admin', label: 'Merchants', icon: Store },
  { path: '/admin/sessions', label: 'All sessions', icon: Images },
  { path: '/admin/analytics', label: 'Totals', icon: BarChart3 },
]

export default function AdminLayout() {
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)

  return (
    <AppShell
      area="Platform admin"
      items={navItems}
      onSignOut={() => {
        logout()
        navigate('/login')
      }}
      account={
        <Link to="/dashboard" className="flex min-h-11 items-center rounded-md px-3 text-text-muted hover:bg-surface-alt hover:text-text">
          Merchant dashboard
        </Link>
      }
    />
  )
}
