# Física 2 — Wiki de Final

Wiki web minimalista para preparar el examen final de **Física 2** (15 unidades temáticas en 4 bloques: Electricidad, Magnetismo, Óptica y Termodinámica), con seguimiento de progreso sincronizado en **Cloudflare D1**.

## Estructura

- `public/` — Frontend estático (HTML/CSS/JS + KaTeX + datasets JSON en `public/data/` e imágenes en `public/img/`).
- `src/index.ts` — Cloudflare Worker API (`/api/progress`, `/api/progress/batch`, `/api/health`) con validación de PIN en escrituras.
- `migrations/0001_init.sql` — Esquema SQLite para Cloudflare D1 (`progress`).
- `scripts/build_data.py` — Compilador de datos desde notas Markdown y banco Multiple Choice.

## Desarrollo local

1. Instalar dependencias:
   ```powershell
   npm install
   ```
2. Copiar `wrangler.example.jsonc` a `wrangler.local.jsonc` y completar `<REPLACE_WITH_YOUR_D1_DATABASE_ID>` (usar un UUID ficticio para pruebas locales).
3. Crear `.dev.vars` (ignorado por Git) con un PIN local:
   ```text
   SYNC_PIN=<YOUR_LOCAL_PIN>
   ```
4. Aplicar la migración local y levantar el servidor:
   ```powershell
   npm run types
   npm run db:migrate:local
   npm run dev
   ```

## Despliegue en Cloudflare Workers + D1

1. Iniciar sesión con Wrangler y crear la base de datos D1:
   ```powershell
   npx wrangler login
   npx wrangler d1 create fisica2-wiki-db
   ```
2. Copiar el `database_id` obtenido dentro de `wrangler.local.jsonc` (archivo ignorado por Git).
3. Aplicar la migración remota, configurar el secret `SYNC_PIN` y desplegar:
   ```powershell
   npx wrangler d1 migrations apply fisica2-wiki-db --remote -c wrangler.local.jsonc
   npx wrangler secret put SYNC_PIN -c wrangler.local.jsonc
   npx wrangler deploy -c wrangler.local.jsonc
   ```
