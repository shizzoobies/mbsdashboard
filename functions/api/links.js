import { requireToken } from "../lib/auth.js";

// Ungrouped cards (null or empty category) sort after grouped ones, then by
// sort_order, then by id for a stable result.
const ORDER =
  "ORDER BY CASE WHEN category IS NULL OR category = '' THEN 1 ELSE 0 END, category, sort_order, id";

// GET /api/links            public, returns active cards for the dashboard
// GET /api/links?all=1      token-protected, returns every card for the admin
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  if (url.searchParams.get("all") === "1") {
    const denied = await requireToken(request, env);
    if (denied) return denied;
    const { results } = await env.DB.prepare("SELECT * FROM links " + ORDER).all();
    return Response.json(results);
  }
  const { results } = await env.DB.prepare(
    "SELECT id, title, description, url, image_url, category, sort_order " +
    "FROM links WHERE is_active = 1 " + ORDER
  ).all();
  return Response.json(results);
}

// POST /api/links  token-protected, creates a card
export async function onRequestPost({ request, env }) {
  const denied = await requireToken(request, env);
  if (denied) return denied;

  let b;
  try {
    b = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const title = str(b && b.title);
  const link = str(b && b.url);
  if (!title || !link) {
    return Response.json({ error: "title and url are required." }, { status: 400 });
  }

  const now = new Date().toISOString();
  const res = await env.DB.prepare(
    "INSERT INTO links (title, description, url, image_url, category, sort_order, is_active, created_at, updated_at) " +
    "VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?8)"
  ).bind(
    title,
    nullable(b.description),
    link,
    nullable(b.image_url),
    nullable(b.category),
    int(b.sort_order, 0),
    b.is_active === 0 || b.is_active === false ? 0 : 1,
    now
  ).run();

  const row = await env.DB.prepare("SELECT * FROM links WHERE id = ?1")
    .bind(res.meta.last_row_id).first();
  return Response.json(row, { status: 201 });
}

function str(v) { return v === undefined || v === null ? "" : String(v).trim(); }
function nullable(v) { const s = str(v); return s === "" ? null : s; }
function int(v, d) { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; }
