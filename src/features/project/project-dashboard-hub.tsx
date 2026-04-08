import type { ReactNode } from 'react'
import { Link } from '@tanstack/react-router'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  GanttChart,
  Hourglass,
  LayoutGrid,
  ListTree,
  Ticket,
  TrendingUp,
  Users,
} from 'lucide-react'

import type { TicketWithConsumedHours } from '#/features/tichket/types'
import { ProgressBar } from '#/shared/components/ui/progresbar'
import { cn } from '#/shared/utils'

type ProjectDashboardHubProps = {
  projectId: string
  tickets: TicketWithConsumedHours[]
}

function aggregateTickets(tickets: TicketWithConsumedHours[]) {
  const total = tickets.length
  const done = tickets.filter((t) => t.status === 'done').length
  const blocked = tickets.filter((t) => t.status === 'blocked').length
  const remaining = total - done
  const progressPct = total > 0 ? Math.round((done / total) * 100) : 0
  return { total, done, blocked, remaining, progressPct }
}

function MetricTile({
  icon,
  label,
  value,
  footer,
  className,
  title,
}: {
  icon: ReactNode
  label: string
  value: ReactNode
  footer?: ReactNode
  className?: string
  title?: string
}) {
  return (
    <div
      title={title}
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-xl border border-border/70 bg-muted/35 px-3 py-3 text-center shadow-sm dark:bg-muted/15',
        className,
      )}
    >
      <div className="flex items-center justify-center gap-1.5 text-muted-foreground">
        {icon}
        <span className="text-[11px] font-medium leading-none">{label}</span>
      </div>
      <p className="text-2xl font-semibold tabular-nums leading-none text-foreground">
        {value}
      </p>
      {footer ? <div className="w-full pt-0.5">{footer}</div> : null}
    </div>
  )
}

function DelayedBar({
  delayed,
  total,
}: {
  delayed: number
  total: number
}) {
  const pct = total > 0 ? Math.min(100, (delayed / total) * 100) : 0
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div
        className="h-full rounded-full bg-amber-500 transition-[width] duration-300 dark:bg-amber-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function ProjectDashboardHub({
  projectId,
  tickets,
}: ProjectDashboardHubProps) {
  const { total, done, blocked, remaining, progressPct } =
    aggregateTickets(tickets)

  const navItemClass =
    'flex min-h-[2.75rem] flex-1 items-center justify-center gap-2 rounded-full border border-border/80 bg-muted/30 px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted/55 dark:bg-muted/20 dark:hover:bg-muted/35'

  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center gap-1 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">プロジェクト</span>
        <span aria-hidden className="text-muted-foreground/80">
          &gt;
        </span>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <MetricTile
          icon={<TrendingUp className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />}
          label="進捗率"
          value={`${progressPct}%`}
          footer={
            <ProgressBar
              className="h-1.5"
              value={progressPct}
              max={100}
              aria-label={`チケット進捗 ${progressPct}%`}
            />
          }
        />
        <MetricTile
          icon={<CheckCircle2 className="size-3.5 shrink-0 text-muted-foreground" />}
          label="完了チケット"
          value={done}
          footer={
            total > 0 ? (
              <ProgressBar
                className="h-1.5"
                value={done}
                max={total}
                aria-label={`完了 ${done} / 全 ${total}`}
              />
            ) : (
              <div className="h-1.5 w-full rounded-full bg-muted" />
            )
          }
        />
        <MetricTile
          icon={<Clock className="size-3.5 shrink-0 text-muted-foreground" />}
          label="残チケット"
          value={remaining}
          footer={
            total > 0 ? (
              <ProgressBar
                className="h-1.5"
                value={remaining}
                max={total}
                aria-label={`残り ${remaining} / 全 ${total}`}
              />
            ) : (
              <div className="h-1.5 w-full rounded-full bg-muted" />
            )
          }
        />
        <MetricTile
          icon={<AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />}
          label="遅延チケット"
          value={blocked}
          title="現状は「保留」ステータスの件数を表示（納期ベースの遅延は未実装）"
          footer={<DelayedBar delayed={blocked} total={total} />}
        />
        <div className="col-span-2 flex flex-col justify-between gap-3 rounded-xl border border-dashed border-border/80 bg-muted/20 px-3 py-3 dark:bg-muted/10 sm:col-span-1">
          <Link
            to="/projects/$projectId/dashboard"
            params={{ projectId }}
            hash="project-tickets"
            className="text-right text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            すべて見る &gt;
          </Link>
          <div className="border-t border-dotted border-border/80" />
          <button
            type="button"
            disabled
            className="flex items-center gap-2 text-left text-xs text-muted-foreground opacity-70"
          >
            <Hourglass className="size-4 shrink-0" />
            <span>AI計画を最適化（準備中）</span>
          </button>
        </div>
      </div>

      <nav
        className="flex flex-col gap-2 sm:flex-row sm:flex-wrap"
        aria-label="プロジェクト内の画面"
      >
        <Link
          to="/projects/$projectId/schedule"
          params={{ projectId }}
          className={navItemClass}
        >
          <LayoutGrid className="size-4 shrink-0 opacity-80" />
          <GanttChart className="size-4 shrink-0 opacity-80" />
          <span className="whitespace-nowrap">WBS・ガント</span>
        </Link>
        <Link
          to="/projects/$projectId/wbs/edit"
          params={{ projectId }}
          className={navItemClass}
        >
          <ListTree className="size-4 shrink-0 opacity-80" />
          <span className="whitespace-nowrap">WBS 編集</span>
        </Link>
        <Link
          to="/projects/$projectId/tickets"
          params={{ projectId }}
          className={navItemClass}
        >
          <Ticket className="size-4 shrink-0 opacity-80" />
          チケット
        </Link>
        <Link
          to="/projects/$projectId/members"
          params={{ projectId }}
          className={navItemClass}
        >
          <Users className="size-4 shrink-0 opacity-80" />
          メンバー
        </Link>
      </nav>
    </section>
  )
}
