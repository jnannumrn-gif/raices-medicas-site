-- =============================================
-- Raíces Médicas — D1 Schema
-- Migración inicial: tabla de recursos
-- =============================================

CREATE TABLE IF NOT EXISTS recursos (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  titulo        TEXT    NOT NULL,
  slug          TEXT    NOT NULL UNIQUE,
  tipo_recurso  TEXT    NOT NULL,   -- 'video', 'documento', 'imagen', 'audio'
  categoria     TEXT    NOT NULL,
  sub_categoria TEXT,
  idioma        TEXT    NOT NULL DEFAULT 'es',
  autor         TEXT,
  fecha         TEXT    NOT NULL,   -- ISO 8601: '2026-03-15'
  canal_origen  TEXT,               -- 'youtube', 'grabacion-propia', 'webinar', etc.
  tags          TEXT,               -- JSON array: '["dialisis","nefrologia"]'
  ruta_publica  TEXT,               -- URL pública del recurso en R2
  ruta_r2       TEXT    NOT NULL,   -- Ruta interna en el bucket R2 (ej: videos/2026/mi-video.mp4)
  estado        TEXT    NOT NULL DEFAULT 'borrador',  -- 'borrador', 'activo', 'archivado'
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Índices para búsquedas frecuentes
CREATE INDEX IF NOT EXISTS idx_recursos_slug        ON recursos(slug);
CREATE INDEX IF NOT EXISTS idx_recursos_categoria   ON recursos(categoria);
CREATE INDEX IF NOT EXISTS idx_recursos_estado      ON recursos(estado);
CREATE INDEX IF NOT EXISTS idx_recursos_tipo        ON recursos(tipo_recurso);
CREATE INDEX IF NOT EXISTS idx_recursos_fecha       ON recursos(fecha DESC);
