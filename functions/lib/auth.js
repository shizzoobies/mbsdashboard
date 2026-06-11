// Bearer-token check for write endpoints. The token is the ADMIN_TOKEN secret.
// The admin UI collects it at login, keeps it in sessionStorage, and sends it as
// "Authorization: Bearer <token>" on every write. It is never shipped in the
// client bundle. We compare SHA-256 digests in constant time so the check does
// not leak the token length or contents through timing.
export async function requireToken(request, env) {
  const header = request.headers.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  const expected = (env.ADMIN_TOKEN || "").trim();
  if (!expected) {
    return Response.json({ error: "Server is missing ADMIN_TOKEN." }, { status: 500 });
  }
  if (!token || !(await constantTimeEqual(token, expected))) {
    return Response.json({ error: "Unauthorized." }, { status: 401 });
  }
  return null;
}

async function constantTimeEqual(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}
