import { requireToken } from "../lib/auth.js";

// The admin resizes images in the browser (max 800px wide) before sending, so
// this endpoint just enforces a hard 500KB cap and an allowed content type as a
// backstop, then stores the bytes in R2 under an opaque key. The returned
// image_url points at /api/image/<key>, which streams the object back out.
const MAX_BYTES = 500 * 1024;
const EXT = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function onRequestPost({ request, env }) {
  const denied = await requireToken(request, env);
  if (denied) return denied;

  if (!env.IMAGES) {
    return Response.json(
      { error: "Image upload is not enabled yet. Paste an image URL instead." },
      { status: 503 }
    );
  }

  const type = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (!EXT[type]) {
    return Response.json(
      { error: "Unsupported image type. Use JPEG, PNG, WebP, or GIF." },
      { status: 415 }
    );
  }

  const buf = await request.arrayBuffer();
  if (buf.byteLength === 0) {
    return Response.json({ error: "Empty upload." }, { status: 400 });
  }
  if (buf.byteLength > MAX_BYTES) {
    return Response.json({ error: "Image is over 500KB. Pick a smaller file." }, { status: 413 });
  }

  const key = crypto.randomUUID() + "." + EXT[type];
  await env.IMAGES.put(key, buf, { httpMetadata: { contentType: type } });
  return Response.json({ image_url: "/api/image/" + key }, { status: 201 });
}
