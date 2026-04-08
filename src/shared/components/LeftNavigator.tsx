import { Link } from '@tanstack/react-router'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { cn } from '@/shared/utils'

const COLLAPSED_STORAGE_KEY = 'tarot-left-nav-collapsed'

/** サイドバー1行。`to` / `params` は TanStack Router の `Link` にそのまま渡す */
export type LeftNavItem = {
  id: string
  label: string
  to: string
  params?: Record<string, string>
}

export type LeftNavigatorProps = {
  title: string
  items: LeftNavItem[]
  /** 検索欄を表示する（既定: false） */
  showSearch?: boolean
  searchPlaceholder?: string
  /** 検索語の対象。未指定なら `label` */
  getSearchText?: (item: LeftNavItem) => string
  emptyMessage?: string
  noMatchMessage?: string
  /** 検索入力の id（複数サイドバーがある場合に指定） */
  searchInputId?: string
}

const defaultGetSearchText = (item: LeftNavItem) => item.label

const navLinkBase =
  'border-l-[3px] border-l-transparent text-sidebar-foreground no-underline transition-[background-color,border-color,box-shadow] duration-150'

const navLinkExpanded =
  'block truncate rounded-r-md py-1.5 pl-2 pr-2 text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'

const navLinkExpandedActive =
  'border-l-sidebar-primary bg-sidebar-primary/15 font-semibold text-sidebar-foreground shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] dark:bg-sidebar-primary/25 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,0.04)]'

const navLinkCollapsed =
  'flex size-9 shrink-0 items-center justify-center rounded-md text-xs font-semibold hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'

const navLinkCollapsedActive =
  'bg-sidebar-primary/25 font-bold text-sidebar-primary-foreground ring-2 ring-sidebar-primary/50 ring-offset-2 ring-offset-sidebar dark:bg-sidebar-primary/35'

export default function LeftNavigator({
  title,
  items,
  showSearch = false,
  searchPlaceholder = '検索…',
  getSearchText = defaultGetSearchText,
  emptyMessage = '項目がありません',
  noMatchMessage = '一致する項目がありません',
  searchInputId = 'left-nav-search',
}: LeftNavigatorProps) {
  const [query, setQuery] = useState('')
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    try {
      if (localStorage.getItem(COLLAPSED_STORAGE_KEY) === '1') {
        setCollapsed(true)
      }
    } catch {
      /* ignore */
    }
  }, [])

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(COLLAPSED_STORAGE_KEY, next ? '1' : '0')
      } catch {
        /* ignore */
      }
      return next
    })
  }

  const filtered = useMemo(() => {
    if (!showSearch) return items
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) =>
      getSearchText(item).toLowerCase().includes(q),
    )
  }, [items, query, showSearch, getSearchText])

  return (
    <aside
      className={cn(
        'flex h-full min-h-0 shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground',
        'transition-[width] duration-200 ease-out',
        collapsed ? 'w-[52px]' : 'w-64',
      )}
    >
      <div
        className={cn(
          'flex shrink-0 items-center gap-2 border-b border-sidebar-border/80 p-2',
          collapsed ? 'flex-col' : 'justify-between',
        )}
      >
        {!collapsed ? (
          <h2 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight">
            {title}
          </h2>
        ) : (
          <span className="sr-only">{title}</span>
        )}
        <button
          type="button"
          onClick={toggleCollapsed}
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-md border border-transparent p-1.5',
            'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
            'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
          )}
          title={collapsed ? 'サイドバーを展開' : 'サイドバーを折りたたむ'}
          aria-expanded={!collapsed}
          aria-controls={collapsed ? 'left-nav-collapsed' : 'left-nav-expanded'}
        >
          {collapsed ? (
            <ChevronRight className="size-4" aria-hidden />
          ) : (
            <ChevronLeft className="size-4" aria-hidden />
          )}
        </button>
      </div>

      <div
        id="left-nav-expanded"
        className={cn(
          'flex min-h-0 flex-1 flex-col overflow-hidden',
          collapsed && 'hidden',
        )}
        aria-hidden={collapsed}
      >
        <div className="flex flex-col gap-3 p-3">
          {showSearch ? (
            <>
              <label className="sr-only" htmlFor={searchInputId}>
                {title}を検索
              </label>
              <input
                id={searchInputId}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                autoComplete="off"
                className={cn(
                  'w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-sm text-foreground shadow-sm',
                  'placeholder:text-muted-foreground',
                  'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
                )}
              />
            </>
          ) : null}
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          {filtered.length === 0 ? (
            <p className="px-1.5 text-xs text-muted-foreground">
              {items.length === 0 ? emptyMessage : noMatchMessage}
            </p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {filtered.map((item) => (
                <li key={item.id}>
                  <Link
                    to={item.to}
                    {...(item.params ? { params: item.params } : {})}
                    activeOptions={{ exact: true }}
                    className={cn(navLinkBase, navLinkExpanded)}
                    activeProps={{
                      className: navLinkExpandedActive,
                    }}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>
      </div>

      {collapsed ? (
        <nav
          id="left-nav-collapsed"
          className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1.5 pb-2 pt-1"
          aria-label={title}
        >
          {filtered.length === 0 ? (
            <p className="px-0.5 text-center text-[10px] leading-tight text-muted-foreground">
              —
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {filtered.map((item) => (
                <li key={item.id} className="flex justify-center">
                  <Link
                    to={item.to}
                    {...(item.params ? { params: item.params } : {})}
                    activeOptions={{ exact: true }}
                    title={item.label}
                    aria-label={item.label}
                    className={navLinkCollapsed}
                    activeProps={{
                      className: navLinkCollapsedActive,
                    }}
                  >
                    {item.label.slice(0, 2)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </nav>
      ) : null}
    </aside>
  )
}
