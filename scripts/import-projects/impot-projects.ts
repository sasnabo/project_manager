import "dotenv/config"

import fs from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { parse } from "csv-parse/sync"

import { db } from "@/db"
import { projects } from "@/db/schema"

// __dirname 相当
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// 引数 or デフォルトCSV（scriptsフォルダ内）
const filePath =
  process.argv[2] ?? path.join(__dirname, "projects.csv")

async function main() {
  const csv = fs.readFileSync(filePath)

  const records = parse(csv, {
    columns: true,
    skip_empty_lines: true,
  })

  const data = records.map((r: any) => ({
    id: r.id || undefined,
    name: r.name,
    description: r.description || null,
    customerId: r.customer_id || null,
    startDate: r.start_date,
    endDate: r.end_date,
    deliveryDate: r.delivery_date,
    createdBy: r.created_by || null,
    archived: r.archived === "true",
  }))

  await db.insert(projects).values(data)

  console.log(`${data.length} projects inserted`)
}

main()