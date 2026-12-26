import { Suspense } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { PageErrorBoundary } from './PageErrorBoundary'

const LINKS = [
  { to: '/', label: 'Runs' },
  { to: '/tests', label: 'Tests' },
]

export function Layout() {
  const { pathname } = useLocation()

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[88rem] items-center gap-x-4 px-4 py-2 sm:gap-x-10 sm:px-6">
          <Link to="/" className="text-lg font-bold whitespace-nowrap sm:text-xl">
            Load Studio
          </Link>
          <nav aria-label="Main" className="flex flex-1 items-center gap-x-3 sm:gap-x-6">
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
            <Link to="/tests/new" className="btn btn-secondary ml-auto max-sm:px-2.5">
              New test
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[88rem] px-4 pt-8 pb-16 sm:px-6">
        <PageErrorBoundary key={pathname}>
          <Suspense fallback={<p className="text-muted">Loading…</p>}>
            <Outlet />
          </Suspense>
        </PageErrorBoundary>
      </main>
    </div>
  )
}
