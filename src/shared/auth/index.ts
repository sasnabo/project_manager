import { db } from "#/db";
import { users } from "#/db/schema";
import { createServerFn } from "@tanstack/react-start";

/** Explicit row shape keeps Drizzle query types from nesting into `createServerFn` inference. */
export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  rateId: string | null;
  hourlyRate: string;
  createdAt: string;
};

export const getCurrentUser = createServerFn({ method: "GET" }).handler(
  async (): Promise<CurrentUser | null> => {
    // Drizzle's select builder is too deep for TS when nested under createServerFn's serializable return inference.
    const rows = (await (db as { select: () => any }).select().from(users).limit(1)) as CurrentUser[];
    return rows.at(0) ?? null;
  },
);