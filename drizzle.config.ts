import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: "./src/db/schema",
  out: './drizzle',           // マイグレーション出力先
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
})