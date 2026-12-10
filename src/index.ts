type ProgressKind = "teoria" | "practica" | "demo" | "mc";
type ProgressStatus = "pending" | "review" | "done";

interface ProgressRow {
  item_id: string;
  kind: ProgressKind;
  unit: number;
  status: ProgressStatus;
  updated_at: string;
}

interface ProgressPayload {
  kind?: unknown;
  unit?: unknown;
  status?: unknown;
}

const VALID_KINDS = new Set<string>(["teoria", "practica", "demo", "mc"]);
const VALID_STATUSES = new Set<string>(["pending", "review", "done"]);

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function verifyPin(request: Request, env: Env): Promise<boolean> {
  const expected = env.SYNC_PIN;
  if (!expected) {
    return false;
  }
  const provided = request.headers.get("X-Sync-Pin") ?? "";
  if (!provided) {
    return false;
  }
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(provided)),
    crypto.subtle.digest("SHA-256", encoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

function validateItemPayload(
  itemId: string,
  body: ProgressPayload
): { kind: ProgressKind; unit: number; status: ProgressStatus } | null {
  if (!itemId || itemId.length > 64 || !/^[A-Za-z0-9_-]+$/.test(itemId)) {
    return null;
  }
  if (typeof body.kind !== "string" || !VALID_KINDS.has(body.kind)) {
    return null;
  }
  if (typeof body.status !== "string" || !VALID_STATUSES.has(body.status)) {
    return null;
  }
  if (typeof body.unit !== "number" || !Number.isInteger(body.unit) || body.unit < 1 || body.unit > 15) {
    return null;
  }
  return {
    kind: body.kind as ProgressKind,
    unit: body.unit,
    status: body.status as ProgressStatus,
  };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/health" && request.method === "GET") {
      return json({ ok: true });
    }

    if (path === "/api/progress" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT item_id, kind, unit, status, updated_at FROM progress"
      ).all<ProgressRow>();

      const items: Record<string, Omit<ProgressRow, "item_id">> = {};
      for (const row of results) {
        items[row.item_id] = {
          kind: row.kind,
          unit: row.unit,
          status: row.status,
          updated_at: row.updated_at,
        };
      }
      return json({ items });
    }

    if (path.startsWith("/api/progress/") && request.method === "PUT") {
      if (!(await verifyPin(request, env))) {
        return json({ error: "Invalid or missing X-Sync-Pin" }, 401);
      }
      const itemId = decodeURIComponent(path.slice("/api/progress/".length));
      let body: ProgressPayload;
      try {
        body = (await request.json()) as ProgressPayload;
      } catch {
        return json({ error: "Invalid JSON body" }, 400);
      }
      const parsed = validateItemPayload(itemId, body);
      if (!parsed) {
        return json({ error: "Invalid item payload" }, 400);
      }

      await env.DB.prepare(
        `INSERT INTO progress (item_id, kind, unit, status, updated_at)
         VALUES (?1, ?2, ?3, ?4, datetime('now'))
         ON CONFLICT(item_id) DO UPDATE SET
           kind = excluded.kind,
           unit = excluded.unit,
           status = excluded.status,
           updated_at = datetime('now')`
      )
        .bind(itemId, parsed.kind, parsed.unit, parsed.status)
        .run();

      return json({ ok: true, item_id: itemId, ...parsed });
    }

    if (path === "/api/progress/batch" && request.method === "POST") {
      if (!(await verifyPin(request, env))) {
        return json({ error: "Invalid or missing X-Sync-Pin" }, 401);
      }
      let payload: { items?: Record<string, ProgressPayload> };
      try {
        payload = (await request.json()) as { items?: Record<string, ProgressPayload> };
      } catch {
        return json({ error: "Invalid JSON body" }, 400);
      }
      if (!payload.items || typeof payload.items !== "object") {
        return json({ error: "Missing items object" }, 400);
      }
      const entries = Object.entries(payload.items);
      if (entries.length > 1000) {
        return json({ error: "Batch exceeds 1000 items limit" }, 400);
      }

      const stmt = env.DB.prepare(
        `INSERT INTO progress (item_id, kind, unit, status, updated_at)
         VALUES (?1, ?2, ?3, ?4, datetime('now'))
         ON CONFLICT(item_id) DO UPDATE SET
           kind = excluded.kind,
           unit = excluded.unit,
           status = excluded.status,
           updated_at = datetime('now')`
      );
      const batch = [];
      for (const [itemId, val] of entries) {
        const parsed = validateItemPayload(itemId, val);
        if (!parsed) {
          return json({ error: `Invalid item in batch: ${itemId}` }, 400);
        }
        batch.push(stmt.bind(itemId, parsed.kind, parsed.unit, parsed.status));
      }
      if (batch.length > 0) {
        await env.DB.batch(batch);
      }
      return json({ ok: true, count: batch.length });
    }

    if (path.startsWith("/api/")) {
      return json({ error: "Not found" }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
