import type { LeftNavItem } from '@/shared/components/LeftNavigator'
import type { Project } from '#/features/project/types'

/** ルート loader のプロジェクト一覧 → 共有サイドバー用アイテム */
export function projectsToSidebarItems(projects: Project[]): LeftNavItem[] {
  return projects.map((p) => ({
    id: p.id,
    label: p.name,
    to: '/projects/$projectId/dashboard',
    params: { projectId: p.id },
  }))
}
