import type { Env, RecursoInput } from "../types";
import { json, errorResponse } from "../utils";

/** GET /api/recursos — List all recursos (with optional filters) */
export async function listRecursos(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const categoria = url.searchParams.get("categoria");
  const tipo = url.searchParams.get("tipo_recurso");
  const estado = url.searchParams.get("estado") ?? "activo";
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 50), 200);
  const offset = Number(url.searchParams.get("offset") ?? 0);

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (estado) {
    conditions.push("estado = ?");
    params.push(estado);
  }
  if (categoria) {
    conditions.push("categoria = ?");
    params.push(categoria);
  }
  if (tipo) {
    conditions.push("tipo_recurso = ?");
    params.push(tipo);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const sql = `SELECT * FROM recursos ${where} ORDER BY fecha DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const { results } = await env.DB.prepare(sql).bind(...params).all();
  return json({ data: results, count: results.length });
}

/** GET /api/recursos/:slug — Get a single recurso by slug */
export async function getRecurso(slug: string, env: Env): Promise<Response> {
  const row = await env.DB.prepare("SELECT * FROM recursos WHERE slug = ?")
    .bind(slug)
    .first();

  if (!row) {
    return errorResponse("Recurso no encontrado", 404);
  }
  return json({ data: row });
}

/** POST /api/recursos — Create a new recurso */
export async function createRecurso(request: Request, env: Env): Promise<Response> {
  let body: RecursoInput;
  try {
    body = await request.json() as RecursoInput;
  } catch {
    return errorResponse("JSON inválido en el cuerpo de la solicitud");
  }

  if (!body.titulo || !body.slug || !body.tipo_recurso || !body.categoria || !body.fecha || !body.ruta_r2) {
    return errorResponse("Campos requeridos: titulo, slug, tipo_recurso, categoria, fecha, ruta_r2");
  }

  const tagsJson = body.tags ? JSON.stringify(body.tags) : null;

  const result = await env.DB.prepare(
    `INSERT INTO recursos (titulo, slug, tipo_recurso, categoria, sub_categoria, idioma, autor, fecha, canal_origen, tags, ruta_publica, ruta_r2, estado)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      body.titulo,
      body.slug,
      body.tipo_recurso,
      body.categoria,
      body.sub_categoria ?? null,
      body.idioma ?? "es",
      body.autor ?? null,
      body.fecha,
      body.canal_origen ?? null,
      tagsJson,
      null, // ruta_publica se genera después
      body.ruta_r2,
      body.estado ?? "borrador"
    )
    .run();

  if (!result.success) {
    return errorResponse("Error al insertar el recurso", 500);
  }

  const created = await env.DB.prepare("SELECT * FROM recursos WHERE slug = ?")
    .bind(body.slug)
    .first();

  return json({ data: created }, 201);
}

/** PUT /api/recursos/:slug — Update an existing recurso */
export async function updateRecurso(slug: string, request: Request, env: Env): Promise<Response> {
  const existing = await env.DB.prepare("SELECT id FROM recursos WHERE slug = ?")
    .bind(slug)
    .first();

  if (!existing) {
    return errorResponse("Recurso no encontrado", 404);
  }

  let body: Partial<RecursoInput>;
  try {
    body = await request.json() as Partial<RecursoInput>;
  } catch {
    return errorResponse("JSON inválido en el cuerpo de la solicitud");
  }

  const fields: string[] = [];
  const values: (string | null)[] = [];

  if (body.titulo !== undefined) { fields.push("titulo = ?"); values.push(body.titulo); }
  if (body.slug !== undefined) { fields.push("slug = ?"); values.push(body.slug); }
  if (body.tipo_recurso !== undefined) { fields.push("tipo_recurso = ?"); values.push(body.tipo_recurso); }
  if (body.categoria !== undefined) { fields.push("categoria = ?"); values.push(body.categoria); }
  if (body.sub_categoria !== undefined) { fields.push("sub_categoria = ?"); values.push(body.sub_categoria ?? null); }
  if (body.idioma !== undefined) { fields.push("idioma = ?"); values.push(body.idioma ?? "es"); }
  if (body.autor !== undefined) { fields.push("autor = ?"); values.push(body.autor ?? null); }
  if (body.fecha !== undefined) { fields.push("fecha = ?"); values.push(body.fecha); }
  if (body.canal_origen !== undefined) { fields.push("canal_origen = ?"); values.push(body.canal_origen ?? null); }
  if (body.tags !== undefined) { fields.push("tags = ?"); values.push(body.tags ? JSON.stringify(body.tags) : null); }
  if (body.ruta_r2 !== undefined) { fields.push("ruta_r2 = ?"); values.push(body.ruta_r2); }
  if (body.estado !== undefined) { fields.push("estado = ?"); values.push(body.estado ?? "borrador"); }

  if (fields.length === 0) {
    return errorResponse("No se enviaron campos para actualizar");
  }

  fields.push("updated_at = datetime('now')");

  const sql = `UPDATE recursos SET ${fields.join(", ")} WHERE slug = ?`;
  values.push(slug);

  await env.DB.prepare(sql).bind(...values).run();

  const newSlug = body.slug ?? slug;
  const updated = await env.DB.prepare("SELECT * FROM recursos WHERE slug = ?")
    .bind(newSlug)
    .first();

  return json({ data: updated });
}

/** DELETE /api/recursos/:slug — Delete a recurso */
export async function deleteRecurso(slug: string, env: Env): Promise<Response> {
  const existing = await env.DB.prepare("SELECT id, ruta_r2 FROM recursos WHERE slug = ?")
    .bind(slug)
    .first<{ id: number; ruta_r2: string }>();

  if (!existing) {
    return errorResponse("Recurso no encontrado", 404);
  }

  // Also delete the file from R2
  try {
    await env.MEDIA_BUCKET.delete(existing.ruta_r2);
  } catch {
    // Log but don't fail if R2 delete fails
    console.error(`Failed to delete R2 object: ${existing.ruta_r2}`);
  }

  await env.DB.prepare("DELETE FROM recursos WHERE slug = ?").bind(slug).run();

  return json({ message: "Recurso eliminado" });
}
