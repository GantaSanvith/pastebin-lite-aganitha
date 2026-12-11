import { neon } from '@neondatabase/serverless';

let sql;
let schemaReady;

export function getDb() {
  if (!process.env.DATABASE_URL) {
    const error = new Error('DATABASE_URL is not configured');
    error.code = 'DATABASE_NOT_CONFIGURED';
    throw error;
  }
  if (!sql) sql = neon(process.env.DATABASE_URL);
  return sql;
}

export async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = getDb();
      await db`CREATE TABLE IF NOT EXISTS pastes (
        id TEXT PRIMARY KEY,
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        expires_at TIMESTAMPTZ NULL,
        max_views INTEGER NULL CHECK (max_views IS NULL OR max_views > 0),
        views INTEGER NOT NULL DEFAULT 0 CHECK (views >= 0)
      )`;
      await db`CREATE INDEX IF NOT EXISTS pastes_expires_at_idx ON pastes (expires_at)`;
    })().catch((error) => {
      schemaReady = undefined;
      throw error;
    });
  }
  await schemaReady;
}

export function getRequestNow(request) {
  if (['1', 'true'].includes((process.env.TEST_MODE || '').toLowerCase())) {
    const testNow = request.headers.get('x-test-now-ms');
    if (testNow !== null && /^\d+$/.test(testNow)) {
      const date = new Date(Number(testNow));
      if (!Number.isNaN(date.getTime())) return date;
    }
  }
  return new Date();
}
