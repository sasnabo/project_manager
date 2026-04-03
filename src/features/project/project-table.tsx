import type { ColumnDef } from '@tanstack/react-table'
// import { useNavigate } from '@tanstack/react-router'
import type { Project } from '#/features/project/types'
import { DataTable } from '@/shared/components/DataTable'

const columns: ColumnDef<Project>[] = [
  {
    accessorKey: 'name',
    header: 'プロジェクト名',
  },
]

type ProjectTableProps = {
  projects: Project[]
}

export function ProjectTable({ projects }: ProjectTableProps) {
  // const navigate = useNavigate()

  return (
    <DataTable
      data={projects}
      columns={columns}
      // onRowClick={(project) => {
      //   navigate({
      //     to: '/projects/$projectId/dashboard',
      //     params: { projectId: String(project.id) },
      //   })
      // }}
    />
  )
}
