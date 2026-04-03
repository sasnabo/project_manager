// features/task/task.service.ts
import { findTasksByProject } from "./task.repository"
import { buildTaskTree } from "./task.tree"

export async function getTaskTree(projectId: string) {
  const tasks = await findTasksByProject({ data: projectId })
  return buildTaskTree(tasks)
}