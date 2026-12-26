import { Suspense } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { PageErrorBoundary } from './PageErrorBoundary'
import { ThemeToggle } from './ThemeToggle'

const LINKS = [
  { to: '/', label: 'New test' },
  { to: '/history', label: 'History' },
  { to: '/compare', label: 'Compare' },
]

export function Layout() {
  const { pathname } = useLocation()

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[88rem] flex-wrap items-center justify-between gap-x-4 px-4 py-2 sm:gap-x-10 sm:px-6">
          <Link to="/" className="text-lg font-bold whitespace-nowrap sm:text-xl">
            Load Studio
          </Link>
          <div className="flex items-center gap-x-2 sm:gap-x-5">
            <nav aria-label="Main" className="flex items-center gap-x-3 sm:gap-x-6">
              {LINKS.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  className="border-b-2 border-transparent py-1.5 text-muted hover:text-ink aria-[current=page]:border-accent aria-[current=page]:text-ink"
                >
                  {label}
                </NavLink>
              ))}
            </nav>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[88rem] px-4 pt-6 pb-16 sm:px-6">
        <PageErrorBoundary key={pathname}>
          <Suspense fallback={<p className="text-muted">Loading…</p>}>
            <Outlet />
          </Suspense>
        </PageErrorBoundary>
      </main>
    </div>
  )
}
