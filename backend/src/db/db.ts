import { Pool, QueryResult, QueryResultRow } from "pg";
import { env } from "../config/env.js";
import { logger } from "../lib/logger.js";

const isLocalDatabase =
  env.DATABASE_URL?.includes("localhost") ||
  env.DATABASE_URL?.includes("127.0.0.1");

const useSsl =
  env.DB_SSL === "true" ||
  (Boolean(env.DATABASE_URL) &&
    !isLocalDatabase &&
    !env.DATABASE_URL!.includes("sslmode=disable"));

export const pool = env.DATABASE_URL
  ? new Pool({
      connectionString: env.DATABASE_URL,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    })
  : new Pool({
      host: env.DB_HOST,
      port: Number(env.DB_PORT),
      database: env.DB_NAME,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      ssl: useSsl ? { rejectUnauthorized: false } : undefined,
    });

pool.on("error", (err) => {
  logger.error(`Unexpected PostgreSQL pool error: ${err.message}`);
});

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  const result = await pool.query<T>(text, params as any[]);
  return result;
}

export async function assertDatabaseConnection() {
  try {
    await pool.query("SELECT 1;");
    logger.info("Connected to postgres");
  } catch (err) {
    throw err;
  }
}
