import { createFileRoute } from '@tanstack/react-router'
import { getProjectById } from '#/features/project/repository'
import { ProjectDashboard } from '#/features/project/project-dashboard'
import type { Project } from '#/features/project/types'

export const Route = createFileRoute("/projects/$projectId/dashboard")({
  loader: async ({ params }) => {
    const project = await getProjectById({ data: { id: params.projectId } })
    return { project: project[0] as Project }
  },
  component: RouteComponent,
})


function RouteComponent() {
  const project = Route.useLoaderData()
  return (
    <ProjectDashboard project={project.project} />
  )
}
