import { requireToken } from "../lib/auth.js";

// The admin login calls this once to validate a token before showing the UI.
// Returns 200 when the bearer token matches ADMIN_TOKEN, 401 otherwise.
export async function onRequestGet({ request, env }) {
  const denied = await requireToken(request, env);
  if (denied) return denied;
  return Response.json({ ok: true });
}
