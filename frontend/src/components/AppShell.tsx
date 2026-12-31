import { useState, type ReactNode } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { LogOut, Menu, X, type LucideIcon } from 'lucide-react'
import Mark from './Mark'

export interface NavItem {
  path: string
  label: string
  icon: LucideIcon
}

interface AppShellProps {
  area: string
  items: NavItem[]
  account?: ReactNode
  onSignOut: () => void
}

/** Shared frame for the merchant dashboard and the admin area. */
export default function AppShell({ area, items, account, onSignOut }: AppShellProps) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const root = items[0].path

  const isActive = (path: string) => (path === root ? pathname === root : pathname.startsWith(path))

  return (
    <div className="min-h-full lg:flex">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <div className="border-b border-border bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3 px-4 py-3 lg:px-5 lg:py-6">
          <Mark size={36} />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-semibold leading-6">Klikku</p>
            <p className="text-xs text-text-muted">{area}</p>
          </div>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="main-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="icon-btn lg:hidden"
          >
            {open ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
          </button>
        </div>

        <div id="main-menu" className={`${open ? 'block' : 'hidden'} lg:flex lg:flex-1 lg:flex-col`}>
          <nav aria-label={area} className="space-y-1 px-3 pb-3 lg:flex-1">
            {items.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                onClick={() => setOpen(false)}
                aria-current={isActive(path) ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-md px-3 transition-colors duration-fast ${
                  isActive(path)
                    ? 'bg-primary-subtle font-semibold text-primary-ink'
                    : 'text-text-muted hover:bg-surface-alt hover:text-text'
                }`}
              >
                <Icon size={20} strokeWidth={1.5} aria-hidden="true" />
                {label}
              </Link>
            ))}
          </nav>
          <div className="border-t border-border p-3">
            {account}
            <button
              onClick={onSignOut}
              className="flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-text-muted transition-colors duration-fast hover:bg-surface-alt hover:text-text"
            >
              <LogOut size={20} strokeWidth={1.5} aria-hidden="true" /> Sign out
            </button>
          </div>
        </div>
      </div>

      <main id="content" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
