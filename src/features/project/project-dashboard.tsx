import type { ReactNode } from 'react'
import type { TicketWithConsumedHours } from '#/features/tichket/types'
import type { Project } from '#/features/project/types'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '#/shared/components/ui/card'
import { ProgressBar } from '#/shared/components/ui/progresbar'
import { cn } from '#/shared/utils'

const TICKET_STATUS_LABEL: Record<TicketWithConsumedHours['status'], string> =
  {
    todo: '未着手',
    doing: '対応中',
    done: '完了',
    blocked: '保留',
  }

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

function parseHours(value: string | null | undefined): number {
  if (value == null || value === '') return 0
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function formatHours(value: number): string {
  return `${new Intl.NumberFormat('ja-JP', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  }).format(value)} h`
}

function statusClassName(status: TicketWithConsumedHours['status']): string {
  switch (status) {
    case 'todo':
      return 'bg-muted text-muted-foreground'
    case 'doing':
      return 'bg-blue-500/15 text-blue-800 dark:text-blue-200'
    case 'done':
      return 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
    case 'blocked':
      return 'bg-amber-500/15 text-amber-900 dark:text-amber-100'
    default:
      return 'bg-muted text-muted-foreground'
  }
}

/** 予定工数を上限に実績を表示。予定なしかつ実績のみのときは実績を100%緑。どちらも0なら空バー。 */
function actualVsEstimateBarProps(
  estimateHours: string | null | undefined,
  consumedHours: string | null | undefined,
): { value: number; max: number } {
  const estimate = parseHours(estimateHours)
  const actual = parseHours(consumedHours)
  if (estimate > 0) return { value: actual, max: estimate }
  if (actual > 0) return { value: actual, max: actual }
  return { value: 0, max: 1 }
}

function MetaRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
      <dt className="shrink-0 text-muted-foreground sm:w-28">{label}</dt>
      <dd className="min-w-0 font-medium text-foreground">{value}</dd>
    </div>
  )
}

export function ProjectDashboard({
  project,
  tickets,
}: {
  project: Project
  tickets: TicketWithConsumedHours[]
}) {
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

      <Card className={cn(cardShell)}>
        <CardHeader className={cardHead}>
          <CardTitle className={cardTitle}>チケット一覧</CardTitle>
        </CardHeader>
        <CardContent className={cn(cardBody, 'pb-3')}>
          {tickets.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              このプロジェクトにチケットはまだありません。
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-xl border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="pb-2 pr-3 font-medium">チケット</th>
                    <th className="w-32 pb-2 pr-3 font-medium">担当者</th>
                    <th className="w-28 pb-2 pr-3 font-medium">ステータス</th>
                    <th className="w-24 pb-2 pr-3 font-medium tabular-nums">
                      予定工数
                    </th>
                    <th className="min-w-48 pb-2 font-medium">
                      実績 / 予定
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => {
                    const estimate = parseHours(t.estimateHours)
                    const actual = parseHours(t.consumedHours)
                    const bar = actualVsEstimateBarProps(
                      t.estimateHours,
                      t.consumedHours,
                    )
                    return (
                      <tr
                        key={t.id}
                        className="border-b border-border/60 last:border-0"
                      >
                        <td className="max-w-56 py-2.5 pr-3 align-top">
                          <span
                            className="line-clamp-2 font-medium text-foreground"
                            title={t.title}
                          >
                            {t.title}
                          </span>
                        </td>
                        <td className="max-w-40 py-2.5 pr-3 align-top text-foreground/90">
                          <span
                            className="line-clamp-2 text-sm"
                            title={t.assigneeName ?? undefined}
                          >
                            {t.assigneeName?.trim() ? t.assigneeName : '—'}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 align-top">
                          <span
                            className={cn(
                              'inline-flex rounded-md px-2 py-0.5 text-xs font-medium',
                              statusClassName(t.status),
                            )}
                          >
                            {TICKET_STATUS_LABEL[t.status]}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 align-top tabular-nums text-foreground/90">
                          {estimate > 0 ? formatHours(estimate) : '—'}
                        </td>
                        <td className="min-w-0 py-2.5 align-top">
                          <div className="flex flex-col gap-1.5">
                            <span className="tabular-nums text-xs text-muted-foreground">
                              {formatHours(actual)}
                              {estimate > 0
                                ? ` / ${formatHours(estimate)}`
                                : ' / 見積なし'}
                            </span>
                            <div className="min-w-0 max-w-md">
                              <ProgressBar
                                value={bar.value}
                                max={bar.max}
                                aria-label={`実績 ${formatHours(actual)}、予定 ${estimate > 0 ? formatHours(estimate) : 'なし'}`}
                              />
                            </div>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
