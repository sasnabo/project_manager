import { createFileRoute, Link } from '@tanstack/react-router'

export const Route = createFileRoute('/projects/$projectId/members')({
  component: MembersPage,
})

function MembersPage() {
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
      <h1 className="text-2xl font-semibold tracking-tight">メンバー</h1>
      <p className="text-sm text-muted-foreground">
        サマリはダッシュボードにあります。専用画面はこれから整備予定です。
      </p>
      <Link
        to="/projects/$projectId/dashboard"
        params={{ projectId }}
        hash="project-members"
        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        メンバーサマリへジャンプ
      </Link>
    </div>
  )
}
