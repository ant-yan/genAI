import { open, Database } from "sqlite";
import sqlite3 from "sqlite3";
import path from "path";
import { randomUUID } from "crypto";
import type { QuoteData, QuoteSummary } from "./types";

const DB_PATH = path.join(process.cwd(), "data", "logistify.db");

let dbPromise: Promise<Database> | null = null;

function getDB(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = initDB();
  }
  return dbPromise;
}

async function initDB(): Promise<Database> {
  const fs = await import("fs");
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = await open({
    filename: DB_PATH,
    driver: sqlite3.Database,
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY,
      query TEXT NOT NULL,
      data TEXT NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      item_name TEXT NOT NULL,
      air_price REAL NOT NULL,
      van_price REAL NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  // Migration: add sea_price column for sea freight support
  try {
    await db.exec(`ALTER TABLE quotes ADD COLUMN sea_price REAL NOT NULL DEFAULT 0`);
  } catch {
    // Column already exists — ignore
  }

  // Migration: rename rail_price → van_price
  try {
    await db.exec(`ALTER TABLE quotes RENAME COLUMN rail_price TO van_price`);
  } catch {
    // Column already renamed or table was created fresh — ignore
  }

  return db;
}

export async function saveQuote(
  query: string,
  data: QuoteData,
): Promise<string> {
  const db = await getDB();
  const id = randomUUID();
  const now = new Date().toISOString();

  await db.run(
    `INSERT INTO quotes (id, query, data, origin, destination, item_name, air_price, van_price, sea_price, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    query,
    JSON.stringify(data),
    data.origin,
    data.destination,
    data.item_name,
    data.air_price,
    data.van_price,
    data.sea_price ?? 0,
    now,
  );

  return id;
}

export async function getQuote(id: string): Promise<QuoteData | null> {
  const db = await getDB();
  const row = await db.get<{ data: string }>(
    `SELECT data FROM quotes WHERE id = ?`,
    id,
  );
  if (!row) return null;
  const parsed = JSON.parse(row.data);
  // Backward compat: old quotes stored with rail_* keys
  if ("rail_price" in parsed && !("van_price" in parsed)) {
    parsed.van_price = parsed.rail_price;
    parsed.van_days_min = parsed.rail_days_min;
    parsed.van_days_max = parsed.rail_days_max;
    parsed.van_breakdown = parsed.rail_breakdown;
    parsed.van_feasible = parsed.rail_feasible;
  }
  // Backward compat: new fields added in platform hardening
  if (!parsed.quote_valid_until) {
    parsed.quote_valid_until = new Date(Date.now() + 14 * 86400000).toISOString();
  }
  if (parsed.estimated_duty_pct == null) {
    parsed.estimated_duty_pct = 0;
  }
  if (!parsed.market_data_date) {
    parsed.market_data_date = new Date().toISOString().slice(0, 10);
  }
  return parsed as QuoteData;
}

export async function listQuotes(
  limit = 20,
  offset = 0,
): Promise<QuoteSummary[]> {
  const db = await getDB();
  const rows = await db.all<QuoteSummary[]>(
    `SELECT id, query, origin, destination, item_name, air_price, van_price, COALESCE(sea_price, 0) as sea_price, created_at
     FROM quotes ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    limit,
    offset,
  );
  return rows;
}

export async function deleteQuote(id: string): Promise<boolean> {
  const db = await getDB();
  const result = await db.run(`DELETE FROM quotes WHERE id = ?`, id);
  return (result.changes ?? 0) > 0;
}
