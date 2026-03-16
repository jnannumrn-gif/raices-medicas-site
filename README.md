# raices-medicas-site

Official website and digital library for Raices Medicas.

Cloudflare Worker API that manages educational medical resources using **D1** (database) and **R2** (file storage).

## Architecture

- **Cloudflare Workers** — Serverless API
- **D1** — SQLite database for resource metadata
- **R2** — Object storage for videos, documents, and media files

## Project Structure

```
raices-medicas-site/
  src/
    index.ts           # Worker entry point & router
    types.ts           # TypeScript interfaces (Env, Recurso, etc.)
    utils.ts           # Response helpers
    routes/
      recursos.ts      # CRUD for the recursos table (D1)
      upload.ts        # File upload/serve/delete (R2)
  schema/
    migrations/
      0001_init.sql    # Initial D1 migration (recursos table)
  wrangler.toml        # Cloudflare Workers configuration
  tsconfig.json
  package.json
```

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create R2 bucket and D1 database (Cloudflare dashboard or CLI)

```bash
# Create the D1 database
npx wrangler d1 create raices-medicas-db

# Copy the database_id from the output into wrangler.toml
```

### 3. Update `wrangler.toml`

Replace `REPLACE_WITH_YOUR_D1_DATABASE_ID` with your actual D1 database ID.

### 4. Run the D1 migration

```bash
# Local
npm run db:migrate:local

# Remote (production)
npm run db:migrate:remote
```

### 5. Development

```bash
npm run dev
```

### 6. Deploy

```bash
npm run deploy
```

## API Endpoints

| Method   | Path                    | Description                          |
| -------- | ----------------------- | ------------------------------------ |
| `GET`    | `/api/recursos`         | List resources (filterable)          |
| `GET`    | `/api/recursos/:slug`   | Get a single resource by slug        |
| `POST`   | `/api/recursos`         | Create a new resource                |
| `PUT`    | `/api/recursos/:slug`   | Update an existing resource          |
| `DELETE` | `/api/recursos/:slug`   | Delete a resource (+ R2 file)        |
| `PUT`    | `/api/upload/:path`     | Upload a file to R2                  |
| `GET`    | `/api/media/:path`      | Serve a file from R2                 |
| `DELETE` | `/api/media/:path`      | Delete a file from R2                |

### Query Parameters for `GET /api/recursos`

| Parameter      | Description                                |
| -------------- | ------------------------------------------ |
| `categoria`    | Filter by category                         |
| `tipo_recurso` | Filter by type (video, documento, etc.)    |
| `estado`       | Filter by status (default: `activo`)       |
| `limit`        | Max results (default: 50, max: 200)        |
| `offset`       | Pagination offset                          |

### Example: Create a resource

```bash
curl -X POST https://your-worker.workers.dev/api/recursos \
  -H "Content-Type: application/json" \
  -d '{
    "titulo": "Introduccion a Dialisis",
    "slug": "intro-dialisis",
    "tipo_recurso": "video",
    "categoria": "Nefrologia",
    "sub_categoria": "Dialisis",
    "idioma": "es",
    "autor": "Dr. Martinez",
    "fecha": "2026-03-15",
    "canal_origen": "grabacion-propia",
    "tags": ["dialisis", "nefrologia", "educacion"],
    "ruta_r2": "videos/2026/03/intro-dialisis.mp4",
    "estado": "activo"
  }'
```

### Example: Upload a video

```bash
curl -X PUT https://your-worker.workers.dev/api/upload/videos/2026/03/intro-dialisis.mp4 \
  -H "Content-Type: video/mp4" \
  --data-binary @./mi-video.mp4
```

## D1 Schema (tabla `recursos`)

| Column          | Type    | Description                              |
| --------------- | ------- | ---------------------------------------- |
| `id`            | INTEGER | Auto-increment primary key               |
| `titulo`        | TEXT    | Resource title                           |
| `slug`          | TEXT    | URL-friendly identifier (unique)         |
| `tipo_recurso`  | TEXT    | video, documento, imagen, audio          |
| `categoria`     | TEXT    | Main category                            |
| `sub_categoria` | TEXT    | Subcategory (optional)                   |
| `idioma`        | TEXT    | Language (default: es)                   |
| `autor`         | TEXT    | Author (optional)                        |
| `fecha`         | TEXT    | Publication date (ISO 8601)              |
| `canal_origen`  | TEXT    | Source channel (optional)                |
| `tags`          | TEXT    | JSON array of tags                       |
| `ruta_publica`  | TEXT    | Public URL                               |
| `ruta_r2`       | TEXT    | Internal R2 path                         |
| `estado`        | TEXT    | borrador, activo, archivado              |
| `created_at`    | TEXT    | Auto-set creation timestamp              |
| `updated_at`    | TEXT    | Auto-set update timestamp                |
