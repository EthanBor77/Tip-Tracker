// Runs on every request: forces HTTPS, answers /api, and serves public/.
const out = (data, status = 200) => Response.json(data, { status });

async function samePin(a, b) {
  // Hash first: timingSafeEqual needs inputs of equal length.
  const hash = (s) =>
    crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  const [x, y] = await Promise.all([hash(a), hash(b)]);
  return crypto.subtle.timingSafeEqual(x, y);
}

const amount = (v) => Math.max(0, Math.round((Number(v) || 0) * 100) / 100);

function validDate(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00Z");
  return !isNaN(d) && d.toISOString().startsWith(s);
}

const isLocal = (host) => host === "localhost" || host === "127.0.0.1";

async function handle(request, env) {
  const url = new URL(request.url);
  if (url.protocol === "http:" && !isLocal(url.hostname)) {
    url.protocol = "https:";
    return Response.redirect(url.href, 308);
  }
  if (url.pathname !== "/api") {
    const page = await env.ASSETS.fetch(request);
    const res = new Response(page.body, page);
    // Tells the browser to use HTTPS by itself from now on.
    res.headers.set("Strict-Transport-Security", "max-age=31536000");
    return res;
  }
  if (request.method !== "POST") return out({ error: "Use POST" }, 405);
  if (!env.PIN) return out({ error: "The PIN is not set up yet" }, 500);

  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const { success } = await env.API_LIMIT.limit({ key: ip });
  if (!success)
    return out({ error: "Too many tries. Wait a minute and try again." }, 429);

  const body = (await request.json().catch(() => null)) || {};
  if (!(await samePin(String(body.pin ?? ""), env.PIN)))
    return out({ error: "Wrong PIN" }, 401);

  switch (body.action) {
    case "list": {
      const { results } = await env.DB.prepare(
        "SELECT work_date, venmo, cash, commission FROM entries ORDER BY work_date",
      ).all();
      return out({ entries: results });
    }
    case "save":
      if (!validDate(body.date)) return out({ error: "Invalid date" }, 400);
      await env.DB.prepare(
        `INSERT INTO entries (work_date, venmo, cash, commission) VALUES (?, ?, ?, ?)
         ON CONFLICT (work_date) DO UPDATE SET venmo = excluded.venmo,
           cash = excluded.cash, commission = excluded.commission,
           updated_at = CURRENT_TIMESTAMP`,
      )
        .bind(
          body.date,
          amount(body.venmo),
          amount(body.cash),
          amount(body.commission),
        )
        .run();
      return out({ ok: true });
    case "delete":
      if (!validDate(body.date)) return out({ error: "Invalid date" }, 400);
      await env.DB.prepare("DELETE FROM entries WHERE work_date = ?")
        .bind(body.date)
        .run();
      return out({ ok: true });
    default:
      return out({ error: "Unknown action" }, 400);
  }
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (e) {
      console.error(e);
      return out({ error: "Something went wrong. Try again." }, 500);
    }
  },
};
