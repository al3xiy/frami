import { Pool as NeonPool } from "@neondatabase/serverless"
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless"
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres"
import { Pool as PgPool } from "pg"
import * as schema from "./schema"
import { isLocalUrl } from "./index"

// Transactions use the serverless WebSocket Pool on Neon, or node-postgres locally.
// Each function creates a short-lived client so serverless invocations stay clean.
export async function withTransaction<T>(
  fn: (tx: Parameters<Parameters<ReturnType<typeof drizzleNeon>["transaction"]>[0]>[0]) => Promise<T>
): Promise<T> {
  const url = process.env.DATABASE_URL
  if (!url) throw new Error("DATABASE_URL is not set")

  if (isLocalUrl(url)) {
    const pool = new PgPool({ connectionString: url })
    try {
      const database = drizzlePg(pool, { schema })
      return await database.transaction(async (tx) => {
        return fn(tx as unknown as Parameters<Parameters<ReturnType<typeof drizzleNeon>["transaction"]>[0]>[0])
      })
    } finally {
      await pool.end()
    }
  }

  const pool = new NeonPool({ connectionString: url })
  try {
    const database = drizzleNeon(pool, { schema })
    return await database.transaction(async (tx) => fn(tx))
  } finally {
    await pool.end()
  }
}
