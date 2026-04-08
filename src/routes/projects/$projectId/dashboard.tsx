import { createFileRoute } from '@tanstack/react-router'
import { getProjectMemberSummariesByProjectId } from '#/features/project-member/repository'
import { getProjectById } from '#/features/project/repository'
import { getTicketsWithConsumedHoursByProjectId } from '#/features/tichket/repository'
import { ProjectDashboard } from '#/features/project/project-dashboard'
import type { ProjectMemberSummary } from '#/features/project-member/types'
import type { Project } from '#/features/project/types'
import type { TicketWithConsumedHours } from '#/features/tichket/types'

export const Route = createFileRoute("/projects/$projectId/dashboard")({
  loader: async ({ params }) => {
    const [projectRows, tickets, memberSummaries] = await Promise.all([
      getProjectById({ data: { id: params.projectId } }),
      getTicketsWithConsumedHoursByProjectId({
        data: { projectId: params.projectId },
      }),
      getProjectMemberSummariesByProjectId({
        data: { projectId: params.projectId },
      }),
    ])
    return {
      project: projectRows[0] as Project,
      tickets: tickets as TicketWithConsumedHours[],
      memberSummaries: memberSummaries as ProjectMemberSummary[],
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { project, tickets, memberSummaries } = Route.useLoaderData()
  return (
    <ProjectDashboard
      project={project}
      tickets={tickets}
      memberSummaries={memberSummaries}
    />
  )
}
