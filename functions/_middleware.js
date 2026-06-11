// Baseline security headers on every response.
//
// The production subdomain (david.mbsdoc.com) sits behind Cloudflare Access, which
// authenticates the provider before any request reaches these functions. Write
// endpoints add a second layer by requiring the ADMIN_TOKEN bearer token (see
// functions/lib/auth.js). This middleware just hardens the response headers.
const CSP = [
  "default-src 'self'",
  "img-src 'self' https: data:",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "script-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export async function onRequest(context) {
  const res = await context.next();
  const headers = new Headers(res.headers);
  headers.set("Content-Security-Policy", CSP);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
