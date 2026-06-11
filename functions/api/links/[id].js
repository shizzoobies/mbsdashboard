import { requireToken } from "../../lib/auth.js";

// PUT /api/links/:id  token-protected, partial update (only provided fields change)
export async function onRequestPut({ request, env, params }) {
  const denied = await requireToken(request, env);
  if (denied) return denied;

  const id = parseInt(params.id, 10);
  if (!Number.isFinite(id)) return Response.json({ error: "Bad id." }, { status: 400 });

  const existing = await env.DB.prepare("SELECT * FROM links WHERE id = ?1").bind(id).first();
  if (!existing) return Response.json({ error: "Not found." }, { status: 404 });

  let b;
  try {
    b = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const merged = {
    title: pick(b.title, existing.title),
    description: pickNullable(b.description, existing.description),
    url: pick(b.url, existing.url),
    image_url: pickNullable(b.image_url, existing.image_url),
    category: pickNullable(b.category, existing.category),
    sort_order: b.sort_order === undefined ? existing.sort_order : int(b.sort_order, existing.sort_order),
    is_active: b.is_active === undefined ? existing.is_active : (b.is_active ? 1 : 0),
  };
  if (!merged.title || !merged.url) {
    return Response.json({ error: "title and url cannot be empty." }, { status: 400 });
  }

  const now = new Date().toISOString();
  await env.DB.prepare(
    "UPDATE links SET title=?1, description=?2, url=?3, image_url=?4, category=?5, " +
    "sort_order=?6, is_active=?7, updated_at=?8 WHERE id=?9"
  ).bind(
    merged.title, merged.description, merged.url, merged.image_url,
    merged.category, merged.sort_order, merged.is_active, now, id
  ).run();

  const row = await env.DB.prepare("SELECT * FROM links WHERE id = ?1").bind(id).first();
  return Response.json(row);
}

// DELETE /api/links/:id  token-protected
export async function onRequestDelete({ request, env, params }) {
  const denied = await requireToken(request, env);
  if (denied) return denied;

  const id = parseInt(params.id, 10);
  if (!Number.isFinite(id)) return Response.json({ error: "Bad id." }, { status: 400 });

  await env.DB.prepare("DELETE FROM links WHERE id = ?1").bind(id).run();
  return Response.json({ ok: true });
}

function pick(v, d) { return v === undefined || v === null ? d : String(v).trim(); }
function pickNullable(v, d) {
  if (v === undefined) return d;
  if (v === null) return null;
  const s = String(v).trim();
  return s === "" ? null : s;
}
function int(v, d) { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; }
