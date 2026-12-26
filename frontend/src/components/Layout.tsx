import { Link, NavLink, Outlet } from 'react-router'

const LINKS = [
  { to: '/', label: 'New test' },
  { to: '/history', label: 'History' },
  { to: '/compare', label: 'Compare' },
]

export function Layout() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 py-2 sm:px-6">
          <Link to="/" className="text-xl font-bold">
            Load Studio
          </Link>
          <nav aria-label="Main" className="flex gap-x-5">
            {LINKS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className="border-b-2 border-transparent py-2 text-muted hover:text-ink aria-[current=page]:border-action aria-[current=page]:text-ink"
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-16 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
