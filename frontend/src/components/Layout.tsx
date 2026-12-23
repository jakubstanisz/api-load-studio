import { NavLink, Outlet } from 'react-router'

const LINKS = [
  { to: '/', label: 'New test' },
  { to: '/history', label: 'History' },
  { to: '/compare', label: 'Compare' },
]

export function Layout() {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-[88rem] flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 py-3 sm:px-6">
          <span className="text-lg font-semibold [font-stretch:90%]">API Load &amp; Latency Studio</span>
          <nav aria-label="Main" className="flex gap-1">
            {LINKS.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm font-medium ${
                    isActive ? 'bg-raised text-ink' : 'text-muted hover:text-ink'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[88rem] px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
