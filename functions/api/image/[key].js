// Streams an uploaded card image back from R2. Keys are opaque uuids with a
// file extension, so there is nothing meaningful to enumerate and these are
// safe to read without a token. Cached hard since keys are immutable.
export async function onRequestGet({ env, params }) {
  if (!env.IMAGES) return new Response("Image storage is not enabled.", { status: 503 });
  const key = String(params.key || "");
  if (!/^[A-Za-z0-9._-]+$/.test(key)) {
    return new Response("Bad key.", { status: 400 });
  }

  const obj = await env.IMAGES.get(key);
  if (!obj) return new Response("Not found.", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("etag", obj.httpEtag);
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return new Response(obj.body, { headers });
}
