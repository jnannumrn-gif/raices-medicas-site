import type { Env } from "../types";
import { json, errorResponse } from "../utils";

/**
 * PUT /api/upload/:path+
 * Upload a file to R2.
 *
 * The caller sends the raw file body (binary) and must set Content-Type.
 * The R2 key will be the path after /api/upload/.
 *
 * Example:
 *   PUT /api/upload/videos/2026/03/dialisis-101.mp4
 *   Content-Type: video/mp4
 *   Body: <raw bytes>
 */
export async function uploadFile(
  r2Key: string,
  request: Request,
  env: Env
): Promise<Response> {
  if (!r2Key) {
    return errorResponse("Se requiere una ruta de archivo. Ejemplo: /api/upload/videos/mi-video.mp4");
  }

  const contentType = request.headers.get("Content-Type") ?? "application/octet-stream";
  const body = await request.arrayBuffer();

  if (body.byteLength === 0) {
    return errorResponse("El cuerpo del archivo está vacío");
  }

  // Upload to R2
  const object = await env.MEDIA_BUCKET.put(r2Key, body, {
    httpMetadata: { contentType },
  });

  return json(
    {
      message: "Archivo subido exitosamente",
      key: object.key,
      size: object.size,
      etag: object.etag,
      ruta_r2: r2Key,
    },
    201
  );
}

/**
 * GET /api/media/:path+
 * Serve a file from R2 (public read).
 */
export async function serveFile(
  r2Key: string,
  env: Env
): Promise<Response> {
  if (!r2Key) {
    return errorResponse("Se requiere una ruta de archivo", 400);
  }

  const object = await env.MEDIA_BUCKET.get(r2Key);

  if (!object) {
    return errorResponse("Archivo no encontrado", 404);
  }

  const headers = new Headers();
  headers.set("Content-Type", object.httpMetadata?.contentType ?? "application/octet-stream");
  headers.set("Cache-Control", "public, max-age=86400");
  headers.set("ETag", object.etag);

  return new Response(object.body, { headers });
}

/**
 * DELETE /api/media/:path+
 * Delete a file from R2.
 */
export async function deleteFile(
  r2Key: string,
  env: Env
): Promise<Response> {
  if (!r2Key) {
    return errorResponse("Se requiere una ruta de archivo", 400);
  }

  await env.MEDIA_BUCKET.delete(r2Key);
  return json({ message: "Archivo eliminado", key: r2Key });
}
