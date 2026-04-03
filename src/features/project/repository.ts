import { createServerFn } from '@tanstack/react-start'
import { db } from '@/db'
import { projects } from '@/db/schema'
import { eq } from 'drizzle-orm'

export const getAllProjects = createServerFn().handler(async () => {
  return db.select().from(projects)
})

export const getProjectById = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    return db.select().from(projects).where(eq(projects.id, data.id))
  })

// export const createProject = createServerFn()
//   .inputValidator((data: { name: string, startDate: Date, endDate: Date, deliveryDate: Date }) => data)
//   .handler(async ({ data }) => {
//     return db.insert(projects).values({ name: data.name, startDate: data.startDate, endDate: data.endDate, deliveryDate: data.deliveryDate }).returning()
//   })
