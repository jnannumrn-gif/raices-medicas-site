import type { Env } from "./types";
import { json, errorResponse, getSegments } from "./utils";
import { listRecursos, getRecurso, createRecurso, updateRecurso, deleteRecurso } from "./routes/recursos";
import { uploadFile, serveFile, deleteFile } from "./routes/upload";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, Authorization",
          "Access-Control-Max-Age": "86400",
        },
      });
    }

    const segments = getSegments(request.url);
    const method = request.method;

    // All routes start with /api
    if (segments[0] !== "api") {
      return json({
        name: "Raíces Médicas API",
        version: "1.0.0",
        endpoints: [
          "GET    /api/recursos",
          "GET    /api/recursos/:slug",
          "POST   /api/recursos",
          "PUT    /api/recursos/:slug",
          "DELETE /api/recursos/:slug",
          "PUT    /api/upload/:path",
          "GET    /api/media/:path",
          "DELETE /api/media/:path",
        ],
      });
    }

    try {
      // --- /api/recursos ---
      if (segments[1] === "recursos") {
        const slug = segments[2];

        if (!slug) {
          if (method === "GET") return listRecursos(request, env);
          if (method === "POST") return createRecurso(request, env);
          return errorResponse("Método no permitido", 405);
        }

        if (method === "GET") return getRecurso(slug, env);
        if (method === "PUT") return updateRecurso(slug, request, env);
        if (method === "DELETE") return deleteRecurso(slug, env);
        return errorResponse("Método no permitido", 405);
      }

      // --- /api/upload/:path+ ---
      if (segments[1] === "upload") {
        const r2Key = segments.slice(2).join("/");
        if (method === "PUT") return uploadFile(r2Key, request, env);
        return errorResponse("Usa PUT para subir archivos", 405);
      }

      // --- /api/media/:path+ ---
      if (segments[1] === "media") {
        const r2Key = segments.slice(2).join("/");
        if (method === "GET") return serveFile(r2Key, env);
        if (method === "DELETE") return deleteFile(r2Key, env);
        return errorResponse("Método no permitido", 405);
      }

      return errorResponse("Ruta no encontrada", 404);
    } catch (err) {
      console.error("Unhandled error:", err);
      const message = err instanceof Error ? err.message : "Error interno del servidor";
      return errorResponse(message, 500);
    }
  },
} satisfies ExportedHandler<Env>;
