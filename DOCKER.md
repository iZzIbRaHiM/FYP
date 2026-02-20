# Running BITE AI with Docker

Docker is set up so **everything runs in containers** without binding your project folder into containers. This avoids Windows path issues (e.g. "Main FYP" or drive letter `d:`).

## Quick start

**Core stack** (app + API + DB + Celery; no ML services, fast start):

```powershell
cd "d:\downloads\FYP-backup\FYP\Main FYP"
docker compose up -d --build
```

**Full stack with ViT + VLM** (image classification and quality check; first build can take 20–40+ min due to large model context):

```powershell
docker compose --profile vlm up -d --build
```

## What runs

| Service     | Port | Description                    |
|------------|------|--------------------------------|
| Frontend   | 3000 | React app                      |
| Backend    | 8000 | Django API                     |
| ViT        | 8001 | Image classification           |
| VLM        | 8002 | Image quality check (with profile `vlm`) |
| Postgres   | 5432 | Database                       |
| Redis      | 6379 | Cache / Celery broker          |
| Celery     | -    | Background tasks               |
| Celery Beat| -    | Scheduler                      |

- App: **http://localhost:3000**
- API: **http://localhost:8000/api**
- Admin: **http://localhost:8000/admin**

## Volumes (no host path bind mounts)

- **backend_media** – uploaded files
- **backend_static** – collected static files
- **postgres_data**, **redis_data** – database and cache
- **vit_cache**, **vlm_cache** – model caches

Code and ML models are **inside the images**. To pick up code changes, rebuild and restart:

```powershell
docker compose --profile vlm up -d --build
```

## If build fails

- **Network errors** (e.g. `Unable to connect to deb.debian.org`): retry when the connection is stable.
- **Out of memory**: VLM needs ~6GB; close other apps or run without VLM: `docker compose up -d --build`.
