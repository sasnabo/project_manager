import { createServerFn } from '@tanstack/react-start'
import { db } from '@/db'
import { tasks } from '@/db/schema'
import { eq } from 'drizzle-orm'

export const findTasksByProject = createServerFn()
  .inputValidator((projectId: string) => projectId)
  .handler(async ({ data: projectId }) => {
    return db.select().from(tasks).where(eq(tasks.projectId, projectId))
  })
