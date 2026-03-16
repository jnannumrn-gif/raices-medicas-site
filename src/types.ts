/** Bindings provided by wrangler.toml */
export interface Env {
  DB: D1Database;
  MEDIA_BUCKET: R2Bucket;
  PUBLIC_R2_URL?: string;
}

/** A row in the `recursos` table */
export interface Recurso {
  id: number;
  titulo: string;
  slug: string;
  tipo_recurso: string;
  categoria: string;
  sub_categoria: string | null;
  idioma: string;
  autor: string | null;
  fecha: string;
  canal_origen: string | null;
  tags: string | null;
  ruta_publica: string | null;
  ruta_r2: string;
  estado: string;
  created_at: string;
  updated_at: string;
}

/** Payload for creating / updating a recurso (without file upload) */
export interface RecursoInput {
  titulo: string;
  slug: string;
  tipo_recurso: string;
  categoria: string;
  sub_categoria?: string;
  idioma?: string;
  autor?: string;
  fecha: string;
  canal_origen?: string;
  tags?: string[];
  ruta_r2: string;
  estado?: string;
}
