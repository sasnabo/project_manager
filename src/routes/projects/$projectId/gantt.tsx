import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/projects/$projectId/gantt')({
  component: GanttPage,
})

function GanttPage() {
  const { projectId } = Route.useParams()
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-6">
      <Link
        to="/projects/$projectId/dashboard"
        params={{ projectId }}
        className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        ← ダッシュボード
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">ガントチャート</h1>
      <p className="text-sm text-muted-foreground">
        この画面はこれから実装予定です。
      </p>
    </div>
  )
}
