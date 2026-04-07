import { createFileRoute } from '@tanstack/react-router'
import { getProjectById } from '#/features/project/repository'
import { getTicketsWithConsumedHoursByProjectId } from '#/features/tichket/repository'
import { ProjectDashboard } from '#/features/project/project-dashboard'
import type { Project } from '#/features/project/types'
import type { TicketWithConsumedHours } from '#/features/tichket/types'

export const Route = createFileRoute("/projects/$projectId/dashboard")({
  loader: async ({ params }) => {
    const [projectRows, tickets] = await Promise.all([
      getProjectById({ data: { id: params.projectId } }),
      getTicketsWithConsumedHoursByProjectId({
        data: { projectId: params.projectId },
      }),
    ])
    return {
      project: projectRows[0] as Project,
      tickets: tickets as TicketWithConsumedHours[],
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { project, tickets } = Route.useLoaderData()
  return <ProjectDashboard project={project} tickets={tickets} />
}
