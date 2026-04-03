import type { ReactNode } from 'react'
import type { Project } from '#/features/project/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '#/shared/components/ui/card'
import { cn } from '#/shared/utils'

function formatDate(value: string | Date | null | undefined): string {
  if (value == null || value === '') return '—'
  if (value instanceof Date) {
    return new Intl.DateTimeFormat('ja-JP', {
      dateStyle: 'medium',
    }).format(value)
  }
  return value
}

function formatBudget(value: string | null | undefined): string {
  if (value == null || value === '') return '—'
  const n = Number(value)
  if (Number.isNaN(n)) return value
  return new Intl.NumberFormat('ja-JP', {
    style: 'currency',
    currency: 'JPY',
    maximumFractionDigits: 0,
  }).format(n)
}

function MetaRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
      <dt className="shrink-0 text-muted-foreground sm:w-28">{label}</dt>
      <dd className="min-w-0 font-medium text-foreground">{value}</dd>
    </div>
  )
}

export function ProjectDashboard({ project }: { project: Project }) {
  const overview =
    project.overview?.trim() ?? '概要はまだ登録されていません。'

  const cardShell = 'gap-3 py-3'
  const cardHead = 'gap-0 space-y-0 px-4 pb-0 pt-0'
  const cardTitle = 'text-lg font-semibold leading-snug tracking-tight'
  const cardBody = 'px-4 pb-2 pt-0'

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="space-y-0.5 border-b border-border pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          {project.name}
        </h1>
        <p className="font-mono text-[11px] text-muted-foreground">
          ID: {project.id}
        </p>
      </header>

      <div className="grid gap-3 md:grid-cols-2">
        <Card className={cn(cardShell, 'h-full min-h-0')}>
          <CardHeader className={cardHead}>
            <CardTitle className={cardTitle}>プロジェクト概要</CardTitle>
          </CardHeader>
          <CardContent
            className={cn(cardBody, 'flex min-h-0 flex-1 flex-col pb-3')}
          >
            <div className="min-h-0 flex-1">
              <p className="text-sm leading-snug whitespace-pre-wrap text-foreground/90">
                {overview}
              </p>
            </div>
            <p className="mt-auto shrink-0 pt-2 text-right text-xs text-muted-foreground tabular-nums">
              作成日 {formatDate(project.createdAt)}
            </p>
          </CardContent>
        </Card>

        <Card className={cn(cardShell, 'h-full min-h-0')}>
          <CardHeader className={cardHead}>
            <CardTitle className={cardTitle}>スケジュール・予算</CardTitle>
          </CardHeader>
          <CardContent className={cardBody}>
            <dl className="space-y-1 text-sm">
              <MetaRow label="開始" value={formatDate(project.startDate)} />
              <MetaRow label="終了" value={formatDate(project.endDate)} />
              <MetaRow label="納期" value={formatDate(project.deadline)} />
              <MetaRow label="予算" value={formatBudget(project.budget)} />
            </dl>
          </CardContent>
        </Card>

      </div>
    </div>
  )
}
