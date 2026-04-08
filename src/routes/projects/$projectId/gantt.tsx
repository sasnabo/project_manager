import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/projects/$projectId/gantt')({
  beforeLoad: ({ params }) => {
    throw redirect({
      to: '/projects/$projectId/schedule',
      params: { projectId: params.projectId },
    })
  },
})
