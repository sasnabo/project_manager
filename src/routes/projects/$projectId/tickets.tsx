import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/projects/$projectId/tickets')({
  component: TicketsPage,
})

function TicketsPage() {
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
      <h1 className="text-2xl font-semibold tracking-tight">チケット</h1>
      <p className="text-sm text-muted-foreground">
        一覧はダッシュボードにあります。専用画面はこれから整備予定です。
      </p>
      <Link
        to="/projects/$projectId/dashboard"
        params={{ projectId }}
        hash="project-tickets"
        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        チケット一覧へジャンプ
      </Link>
    </div>
  )
}
