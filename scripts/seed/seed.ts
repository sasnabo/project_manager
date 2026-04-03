import "dotenv/config"
import { db } from "@/db"
import {
  users,
  projects,
  projectMembers,
  wbsNodes,
  tickets,
  workLogs
} from "@/db/schema"

async function seed() {
  console.log("🌱 Seeding start...")

  // =========================
  // リセット（開発用）
  // =========================
  await db.execute(`TRUNCATE TABLE 
    work_logs, tickets, wbs_nodes, project_members, projects, users 
    RESTART IDENTITY CASCADE`)

  // =========================
  // Users
  // =========================
  const [u1, u2, u3] = await db.insert(users).values([
    {
      name: "佐藤 太郎",
      email: "taro@example.com",
      hourlyRate: "5000"
    },
    {
      name: "鈴木 花子",
      email: "hanako@example.com",
      hourlyRate: "4500"
    },
    {
      name: "田中 次郎",
      email: "jiro@example.com",
      hourlyRate: "4000"
    }
  ]).returning()

  // =========================
  // Project
  // =========================
  const [p1] = await db.insert(projects).values({
    name: "WBS管理ツール開発",
    deadline: "2026-06-30",
    budget: "3000000"
  }).returning()

  // =========================
  // Members
  // =========================
  await db.insert(projectMembers).values([
    {
      projectId: p1.id,
      userId: u1.id,
      role: "manager"
    },
    {
      projectId: p1.id,
      userId: u2.id,
      role: "leader"
    },
    {
      projectId: p1.id,
      userId: u3.id,
      role: "member"
    }
  ])

  // =========================
  // WBS
  // =========================
  const [root] = await db.insert(wbsNodes).values({
    projectId: p1.id,
    name: "プロジェクト全体",
    sortOrder: 0
  }).returning()

  const [frontend, backend] = await db.insert(wbsNodes).values([
    {
      projectId: p1.id,
      parentId: root.id,
      name: "フロントエンド",
      sortOrder: 1
    },
    {
      projectId: p1.id,
      parentId: root.id,
      name: "バックエンド",
      sortOrder: 2
    }
  ]).returning()

  // =========================
  // Tickets
  // =========================
  const [t1, t2] = await db.insert(tickets).values([
    {
      projectId: p1.id,
      wbsNodeId: frontend.id,
      title: "ダッシュボードUI作成",
      assigneeId: u2.id,
      status: "doing",
      estimateHours: "40"
    },
    {
      projectId: p1.id,
      wbsNodeId: backend.id,
      title: "API設計",
      assigneeId: u3.id,
      status: "todo",
      estimateHours: "32"
    }
  ]).returning()

  // =========================
  // Work Logs
  // =========================
  await db.insert(workLogs).values([
    {
      ticketId: t1.id,
      userId: u2.id,
      hours: "5",
      workDate: "2026-03-25",
      hourlyRateSnapshot: "4500"
    },
    {
      ticketId: t1.id,
      userId: u2.id,
      hours: "3",
      workDate: "2026-03-26",
      hourlyRateSnapshot: "4500"
    }
  ])

  console.log("✅ Seeding done")
}

seed().catch((e) => {
  console.error(e)
  process.exit(1)
})