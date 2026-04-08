import { createFileRoute, Link } from '@tanstack/react-router'

import {
  getTicketCountsByWbsNodeForProject,
  getWbsNodesByProjectId,
} from '#/features/schedule/repository'
import type { WbsNodeRow, WbsTicketDirectCount } from '#/features/schedule/types'
import { WbsGanttView } from '#/features/schedule/wbs-gantt-view'
import { cn } from '#/shared/utils'

export type ScheduleSearch = {
  edit: boolean
}

export const Route = createFileRoute('/projects/$projectId/schedule')({
  validateSearch: (raw: Record<string, unknown>): ScheduleSearch => ({
    edit: raw.edit === '1' || raw.edit === true || raw.edit === 1,
  }),
  loader: async ({ params }) => {
    const [rows, ticketCountsByWbsNode] = await Promise.all([
      getWbsNodesByProjectId({ data: { projectId: params.projectId } }),
      getTicketCountsByWbsNodeForProject({
        data: { projectId: params.projectId },
      }),
    ])
    return {
      nodes: rows as WbsNodeRow[],
      ticketCountsByWbsNode: ticketCountsByWbsNode as WbsTicketDirectCount[],
    }
  },
  component: SchedulePage,
})

function SchedulePage() {
  const { projectId } = Route.useParams()
  const { edit: editMode } = Route.useSearch()
  const { nodes, ticketCountsByWbsNode } = Route.useLoaderData()

  return (
    <div
      className={cn(
        'mx-auto flex flex-col gap-4 p-4 sm:p-6',
        editMode ? 'max-w-6xl' : 'max-w-480',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link
            to="/projects/$projectId/dashboard"
            params={{ projectId }}
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            ← ダッシュボード
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            WBS / ガントチャート
          </h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            左に WBS ツリー、右にタイムラインを一体表示。親子間の依存を破線で結び、今日位置は琥珀色のイナズマ線で示します。
            {editMode ? (
              <span className="mt-1 block text-amber-700 dark:text-amber-400">
                編集モード: 名前はダブルクリック、期間はガント上をドラッグ。＋で子追加、−で子なしのみ削除。親・並びは「WBS
                を編集」へ。
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-center">
          <div className="flex rounded-lg border border-border bg-muted/30 p-0.5 text-xs font-medium">
            <Link
              to="/projects/$projectId/schedule"
              params={{ projectId }}
              search={{}}
              className={cn(
                'rounded-md px-2.5 py-1.5 transition-colors',
                !editMode
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              閲覧
            </Link>
            <Link
              to="/projects/$projectId/schedule"
              params={{ projectId }}
              search={{ edit: '1' }}
              className={cn(
                'rounded-md px-2.5 py-1.5 transition-colors',
                editMode
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              編集
            </Link>
          </div>
          <Link
            to="/projects/$projectId/wbs/edit"
            params={{ projectId }}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            WBS を編集
          </Link>
        </div>
      </div>
      <WbsGanttView
        nodes={nodes}
        ticketCountsByWbsNode={ticketCountsByWbsNode}
        editMode={editMode}
        projectId={projectId}
      />
    </div>
  )
}
