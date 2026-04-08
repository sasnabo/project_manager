import { createFileRoute } from '@tanstack/react-router'

import { getWbsNodesByProjectId } from '#/features/schedule/repository'
import { WbsEditPage } from '#/features/schedule/wbs-edit-page'
import type { WbsNodeRow } from '#/features/schedule/types'

export const Route = createFileRoute('/projects/$projectId/wbs/edit')({
  loader: async ({ params }) => {
    const rows = await getWbsNodesByProjectId({
      data: { projectId: params.projectId },
    })
    return { nodes: rows as WbsNodeRow[] }
  },
  component: WbsEditRoute,
})

function WbsEditRoute() {
  const { projectId } = Route.useParams()
  const { nodes } = Route.useLoaderData()

  return <WbsEditPage projectId={projectId} nodes={nodes} />
}
