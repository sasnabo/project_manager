import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  integer,
  numeric,
  date,
  pgEnum,
  uniqueIndex
} from "drizzle-orm/pg-core"

import { eq, relations, sql } from "drizzle-orm"

/* =========================
   ENUM定義
========================= */

export const projectRoleEnum = pgEnum("project_role", [
  "manager",
  "leader",
  "member"
])

export const ticketStatusEnum = pgEnum("ticket_status", [
  "todo",
  "doing",
  "done",
  "blocked"
])

/* =========================
   users
========================= */

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  rateId: uuid("rate_id"),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  hourlyRate: numeric("hourly_rate", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull()
})

/* =========================
   projects
========================= */

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  deadline: date("deadline"),
  budget: numeric("budget", { precision: 12, scale: 2 }),
  startDate: date("start_date"),
  endDate: date("end_date"),
  overview: text("overview"),
  createdAt: timestamp("created_at").defaultNow().notNull()
})

/* =========================
   project_members
========================= */

export const projectMembers = pgTable(
  "project_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
      .references(() => projects.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    role: projectRoleEnum("role").notNull()
  },
  (table) => {
    return {
      uniqueMember: uniqueIndex("unique_project_user").on(
        table.projectId,
        table.userId
      ),
      uniqueManager: uniqueIndex("unique_project_manager")
      .on(table.projectId)
      .where(sql`role = 'manager'`)
    }
  }
)

/* =========================
   wbs_nodes
========================= */

export const wbsNodes = pgTable("wbs_nodes", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .references(() => projects.id, { onDelete: "cascade" })
    .notNull(),
  parentId: uuid("parent_id"),
  name: varchar("name", { length: 255 }).notNull(),
  startDate: date("start_date"),
  endDate: date("end_date"),
  sortOrder: integer("sort_order").default(0).notNull()
})

/* =========================
   tickets
========================= */

export const tickets = pgTable("tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .references(() => projects.id, { onDelete: "cascade" })
    .notNull(),
  wbsNodeId: uuid("wbs_node_id")
    .references(() => wbsNodes.id, { onDelete: "set null" }),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  assigneeId: uuid("assignee_id")
    .references(() => users.id, { onDelete: "set null" }),
  status: ticketStatusEnum("status").default("todo").notNull(),
  estimateHours: numeric("estimate_hours", { precision: 6, scale: 2 }),
  createdAt: timestamp("created_at").defaultNow().notNull()
})

/* =========================
   work_logs
========================= */

export const workLogs = pgTable("work_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  ticketId: uuid("ticket_id")
    .references(() => tickets.id, { onDelete: "cascade" })
    .notNull(),
  userId: uuid("user_id")
    .references(() => users.id, { onDelete: "cascade" })
    .notNull(),
  hours: numeric("hours", { precision: 5, scale: 2 }).notNull(),
  workDate: date("work_date").notNull(),
  hourlyRateSnapshot: numeric("hourly_rate_snapshot", {
    precision: 10,
    scale: 2
  }).notNull()
})

/* =========================
   Relations
========================= */

export const usersRelations = relations(users, ({ many }) => ({
  projectMembers: many(projectMembers),
  workLogs: many(workLogs)
}))

export const projectsRelations = relations(projects, ({ many }) => ({
  members: many(projectMembers),
  wbsNodes: many(wbsNodes),
  tickets: many(tickets)
}))

export const projectMembersRelations = relations(
  projectMembers,
  ({ one }) => ({
    project: one(projects, {
      fields: [projectMembers.projectId],
      references: [projects.id]
    }),
    user: one(users, {
      fields: [projectMembers.userId],
      references: [users.id]
    })
  })
)

export const wbsNodesRelations = relations(wbsNodes, ({ one, many }) => ({
  project: one(projects, {
    fields: [wbsNodes.projectId],
    references: [projects.id]
  }),
  parent: one(wbsNodes, {
    fields: [wbsNodes.parentId],
    references: [wbsNodes.id]
  }),
  children: many(wbsNodes),
  tickets: many(tickets)
}))

export const ticketsRelations = relations(tickets, ({ one, many }) => ({
  project: one(projects, {
    fields: [tickets.projectId],
    references: [projects.id]
  }),
  wbsNode: one(wbsNodes, {
    fields: [tickets.wbsNodeId],
    references: [wbsNodes.id]
  }),
  assignee: one(users, {
    fields: [tickets.assigneeId],
    references: [users.id]
  }),
  workLogs: many(workLogs)
}))

export const workLogsRelations = relations(workLogs, ({ one }) => ({
  ticket: one(tickets, {
    fields: [workLogs.ticketId],
    references: [tickets.id]
  }),
  user: one(users, {
    fields: [workLogs.userId],
    references: [users.id]
  })
}))
