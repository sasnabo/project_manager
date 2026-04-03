import { getRouteApi, Link } from '@tanstack/react-router'
import ThemeToggle from './ThemeToggle'

const rootRoute = getRouteApi('__root__')

export default function Header() {
  const data = rootRoute.useLoaderData()
  const currentUser = data?.currentUser ?? null

  return (
    <header className="sticky top-0 z-50 shrink-0 border-b border-[var(--line)] bg-[var(--header-bg)] px-4 backdrop-blur-lg">
      <nav className="flex justify-between flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:py-4">
        <h2 className="m-0 flex-shrink-0 text-base font-semibold tracking-tight">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--chip-line)] bg-[var(--chip-bg)] px-3 py-1.5 text-sm text-[var(--sea-ink)] no-underline shadow-[0_8px_24px_rgba(30,90,72,0.08)] sm:px-4 sm:py-2"
          >
            <span className="h-2 w-2 rounded-full bg-[linear-gradient(90deg,#56c6be,#7ed3bf)]" />
            Zen Task
          </Link>
        </h2>

        <div className="order-1 flex w-full flex-wrap items-center gap-x-4 gap-y-1 pb-1 text-sm font-semibold sm:order-1 sm:w-auto sm:flex-nowrap sm:pb-0">
          <div className="ml-auto flex items-center gap-1.5 sm:ml-0 sm:gap-2">
            <ThemeToggle />
          </div>
          <Link
            to="/"
            className="nav-link"
            activeProps={{ className: 'nav-link is-active' }}
          >
            Home
          </Link>
          <a
            href="https://tanstack.com/start/latest/docs/framework/react/overview"
            className="nav-link"
            target="_blank"
            rel="noreferrer"
          >
            Docs
          </a>

          <a href="/settings" className="text-sm font-semibold">
            {currentUser?.name ?? '—'}
          </a>
        </div>
      </nav>
    </header>
  )
}
