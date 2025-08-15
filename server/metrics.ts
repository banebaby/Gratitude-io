// server/metrics.ts
// One-file, low-risk metrics implementation for TipLink (Node/Express + Drizzle + Neon)

import type { Express, Request, Response, NextFunction } from 'express';
import { sql } from 'drizzle-orm';
import type { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { drizzle } from 'drizzle-orm/neon-http';

// -------------------------------
// Config (safe defaults)
// -------------------------------
const METRICS_TTL_MS = 5 * 60 * 1000; // 5 minutes, matches existing analytics TTL
const DEFAULT_RANGE_DAYS = 30;        // chart default
const MAX_RANGE_DAYS = 90;            // basic guardrail

// -------------------------------
// Small cache with in-flight dedupe
// -------------------------------
type CacheRecord<T> = { data: T; expiresAt: number };
const memory = new Map<string, CacheRecord<any>>();
const inflight = new Map<string, Promise<any>>();

function cacheKey(parts: Record<string, string | number | undefined>) {
  return 'metrics:v1:' + Object.entries(parts).map(([k, v]) => `${k}=${v}`).join('|');
}

async function getCached<T>(key: string, ttlMs: number, compute: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = memory.get(key);
  if (hit && hit.expiresAt > now) return hit.data;

  if (inflight.has(key)) return inflight.get(key)!;

  const p = compute()
    .then((data) => {
      memory.set(key, { data, expiresAt: now + ttlMs });
      inflight.delete(key);
      return data;
    })
    .catch((e) => {
      inflight.delete(key);
      throw e;
    });

  inflight.set(key, p);
  return p;
}

export function invalidateMetricsForProfile(profileId: string) {
  const needle = `profileId=${profileId}`;
  const keysToDelete = Array.from(memory.keys()).filter(k => k.includes(needle));
  keysToDelete.forEach(k => memory.delete(k));
}

// -------------------------------
// Types returned to the client
// -------------------------------
type Summary = {
  pendingCount: number;
  pendingAmount: number;
  approvedCount: number;
  totalEarned: number;
  uniqueScans: number;
  conversions: number;
  conversionRate: number; // percent 0..100
  goal: { target: number; current: number };
  todayEarnings: number;
  todayTips: number;
  weekEarnings: number;
  monthEarnings: number;
};

type TimeBucket = { t: string; amount: number; tips: number };
type Series = { buckets: TimeBucket[] };

// -------------------------------
// Handlers
// -------------------------------
function parsePositiveInt(v: any, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function validateUuid(v: any): string | null {
  if (typeof v !== 'string') return null;
  // Basic UUID format validation (36 chars with hyphens in correct positions)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(v) ? v : null;
}

function sendJson(res: Response, data: any) {
  res.setHeader('Cache-Control', 'private, max-age=0, no-store'); // protected content
  res.setHeader('X-Metrics-Generated-At', new Date().toISOString());
  res.json(data);
}

// Core SQL helpers — compact, single round-trips.
async function querySummary(db: NeonHttpDatabase<any>, profileId: string, sinceIso?: string, untilIso?: string): Promise<Summary> {
  // Boundaries (inclusive start, exclusive end)
  const since = sinceIso ? new Date(sinceIso) : new Date(0);
  const until = untilIso ? new Date(untilIso) : new Date();

  // Calculate today's boundaries
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  // Drizzle raw SQL to avoid ORM chatter; all fields exist per your brief.
  const rows = await db.execute(sql/* sql */`
    WITH t AS (
      SELECT
        COUNT(*) FILTER (WHERE status = 'pending')                               AS pending_count,
        COALESCE(SUM(amount) FILTER (WHERE status = 'pending'), 0)::float        AS pending_amount,
        COUNT(*) FILTER (WHERE status = 'approved')                              AS approved_count,
        COALESCE(SUM(amount) FILTER (WHERE status = 'approved'), 0)::float       AS total_earned,
        COUNT(*) FILTER (WHERE status = 'approved' AND created_at >= ${todayStart}) AS today_tips,
        COALESCE(SUM(amount) FILTER (WHERE status = 'approved' AND created_at >= ${todayStart}), 0)::float AS today_earnings,
        COALESCE(SUM(amount) FILTER (WHERE status = 'approved' AND created_at >= ${weekStart}), 0)::float AS week_earnings,
        COALESCE(SUM(amount) FILTER (WHERE status = 'approved' AND created_at >= ${monthStart}), 0)::float AS month_earnings
      FROM tips
      WHERE profile_id = ${profileId}
        AND created_at >= ${since}
        AND created_at <  ${until}
    ),
    s AS (
      SELECT
        COUNT(*)                                   AS scans,
        COUNT(*) FILTER (WHERE converted_to_tip)   AS conversions,
        COUNT(DISTINCT ip_hash)                    AS unique_visitors
      FROM qr_scans
      WHERE profile_id = ${profileId}
        AND created_at >= ${since}
        AND created_at <  ${until}
    ),
    g AS (
      SELECT goal_amount::float AS target_amount, current_amount::float AS current_amount
      FROM monthly_goals
      WHERE profile_id = ${profileId}
      ORDER BY created_at DESC NULLS LAST, id DESC
      LIMIT 1
    )
    SELECT
      t.pending_count, t.pending_amount, t.approved_count, t.total_earned,
      t.today_tips, t.today_earnings, t.week_earnings, t.month_earnings,
      s.scans, s.conversions, s.unique_visitors,
      COALESCE(g.target_amount, 0)::float AS goal_target,
      COALESCE(g.current_amount, 0)::float AS goal_current
    FROM t CROSS JOIN s LEFT JOIN g ON TRUE;
  `);

  const rowsArray = Array.isArray(rows) ? rows : Array.from(rows as any);
  const r = rowsArray[0] || {};
  const scans = Number(r?.scans ?? 0);
  const conversions = Number(r?.conversions ?? 0);
  const rate = scans === 0 ? 0 : Math.round((conversions / scans) * 10000) / 100; // two decimals

  return {
    pendingCount: Number(r?.pending_count ?? 0),
    pendingAmount: Number(r?.pending_amount ?? 0),
    approvedCount: Number(r?.approved_count ?? 0),
    totalEarned: Number(r?.total_earned ?? 0),
    todayTips: Number(r?.today_tips ?? 0),
    todayEarnings: Number(r?.today_earnings ?? 0),
    weekEarnings: Number(r?.week_earnings ?? 0),
    monthEarnings: Number(r?.month_earnings ?? 0),
    uniqueScans: Number(r?.unique_visitors ?? 0),
    conversions,
    conversionRate: rate,
    goal: { target: Number(r?.goal_target ?? 0), current: Number(r?.goal_current ?? 0) },
  };
}

async function querySeries(db: NeonHttpDatabase<any>, profileId: string, days: number): Promise<Series> {
  const now = new Date();
  const from = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const rows = await db.execute(sql/* sql */`
    SELECT
      date_trunc('day', created_at) AS bucket,
      COALESCE(SUM(amount) FILTER (WHERE status = 'approved'), 0)::float AS amount,
      COUNT(*)  FILTER (WHERE status = 'approved') AS tips
    FROM tips
    WHERE profile_id = ${profileId}
      AND created_at >= ${from}
      AND created_at <  ${now}
    GROUP BY 1
    ORDER BY 1 ASC;
  `);

  const rowsArray = Array.isArray(rows) ? rows : Array.from(rows as any);
  const buckets: TimeBucket[] = rowsArray.map((r: any) => ({
    t: new Date(r.bucket as string).toISOString().slice(0, 10), // YYYY-MM-DD
    amount: Number(r.amount ?? 0),
    tips: Number(r.tips ?? 0),
  }));

  return { buckets };
}

// Express route wrappers with small cache
export function registerMetricsRoutes(app: Express, deps: { db: NeonHttpDatabase<any> }) {
  const { db } = deps;

  // GET /api/metrics/summary?profileId=uuid&since=ISO&until=ISO
  app.get('/api/metrics/summary', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profileId = validateUuid(req.query.profileId);
      if (!profileId) return res.status(400).json({ error: 'Valid profileId (UUID) required' });
      const since = typeof req.query.since === 'string' ? req.query.since : undefined;
      const until = typeof req.query.until === 'string' ? req.query.until : undefined;

      const key = cacheKey({ kind: 'summary', profileId, since: since || '0', until: until || 'now' });
      const data = await getCached<Summary>(key, METRICS_TTL_MS, () => querySummary(db, profileId, since, until));

      sendJson(res, data);
    } catch (e) { next(e); }
  });

  // GET /api/metrics/timeseries?profileId=uuid&days=30
  app.get('/api/metrics/timeseries', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profileId = validateUuid(req.query.profileId);
      if (!profileId) return res.status(400).json({ error: 'Valid profileId (UUID) required' });
      const days = Math.min(parsePositiveInt(req.query.days, DEFAULT_RANGE_DAYS), MAX_RANGE_DAYS);

      const key = cacheKey({ kind: 'ts', profileId, days });
      const data = await getCached<Series>(key, METRICS_TTL_MS, () => querySeries(db, profileId, days));

      sendJson(res, data);
    } catch (e) { next(e); }
  });
}

// -------------------------------
// Where to call invalidation (copy/paste these lines):
// -------------------------------
// 1) After inserting a tip (any status) for profileId:
//    invalidateMetricsForProfile(profileId);
//
// 2) After a tip status change (pending -> approved/rejected):
//    invalidateMetricsForProfile(profileId);
//
// 3) After writing a qr_scans row or toggling converted_to_tip:
//    invalidateMetricsForProfile(profileId);
//
// 4) After updating monthly_goals for a profile:
//    invalidateMetricsForProfile(profileId);
//
// These calls keep the dashboard fresh without waiting 5 minutes.
// -------------------------------