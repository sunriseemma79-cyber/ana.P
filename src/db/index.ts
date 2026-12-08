import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schema";

export type DB = NodePgDatabase<typeof schema>;

type G = typeof globalThis & { __anneDb?: Promise<DB> };
const g = globalThis as G;

async function connect(): Promise<DB> {
  const url = process.env.DATABASE_URL?.trim();
  if (url) {
    const { Pool } = await import("pg");
    const pool = new Pool({
      connectionString: url,
      max: 10,
      ssl: /sslmode=require|supabase|neon/.test(url) ? { rejectUnauthorized: false } : undefined,
    });
    return drizzlePg(pool, { schema });
  }
  // Local development: embedded PostgreSQL (PGlite) persisted to ./.data/pglite
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const client = new PGlite(process.env.PGLITE_DIR || "./.data/pglite");
  await client.waitReady;
  return drizzle(client, { schema }) as unknown as DB;
}

/** Shared database connection (one per process, survives dev hot-reloads). */
export function getDb(): Promise<DB> {
  if (!g.__anneDb) g.__anneDb = connect();
  return g.__anneDb;
}

export { schema };
