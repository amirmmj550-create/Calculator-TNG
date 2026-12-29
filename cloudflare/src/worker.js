const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    ...headers,
  },
});

const ALLOWED_ORIGINS = new Set([
  "http://tauri.localhost",
  "https://tauri.localhost",
  "http://localhost",
  "http://127.0.0.1",
]);

export function parseVersion(value) {
  if (typeof value !== "string") return null;
  const match = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-([0-9A-Za-z.-]+))?$/.exec(value.trim());
  if (!match) return null;
  const prerelease = match[4] || null;
  if (prerelease && prerelease.split(".").some(part => !part || (/^[0-9]+$/.test(part) && part.length > 1 && part.startsWith("0")))) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease,
  };
}

export function compareVersions(left, right) {
  const a = typeof left === "string" ? parseVersion(left) : left;
  const b = typeof right === "string" ? parseVersion(right) : right;
  if (!a || !b) throw new TypeError("Both version strings must be valid semantic versions.");
  for (const key of ["major", "minor", "patch"]) {
    if (a[key] !== b[key]) return a[key] > b[key] ? 1 : -1;
  }
  if (a.prerelease === b.prerelease) return 0;
  if (a.prerelease === null) return 1;
  if (b.prerelease === null) return -1;
  const aa = a.prerelease.split(".");
  const bb = b.prerelease.split(".");
  for (let i = 0; i < Math.max(aa.length, bb.length); i++) {
    if (aa[i] === undefined) return -1;
    if (bb[i] === undefined) return 1;
    if (aa[i] === bb[i]) continue;
    const an = /^[0-9]+$/.test(aa[i]);
    const bn = /^[0-9]+$/.test(bb[i]);
    if (an && bn) return Number(aa[i]) > Number(bb[i]) ? 1 : -1;
    if (an !== bn) return an ? -1 : 1;
    return aa[i] > bb[i] ? 1 : -1;
  }
  return 0;
}

function corsHeaders(request) {
  const origin = request.headers.get("Origin");
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return {};
  return {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "Authorization, Content-Type",
    "access-control-max-age": "86400",
    "vary": "Origin",
  };
}

function safeEqual(a, b) {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i++) diff |= (left[i] || 0) ^ (right[i] || 0);
  return diff === 0;
}

function parseRelease(row) {
  if (!row) return null;
  let notes = {};
  try { notes = JSON.parse(row.notes_json || "{}"); } catch { notes = {}; }
  return {
    version: row.version,
    channel: row.channel,
    publishedAt: row.published_at,
    minSupportedVersion: row.min_supported_version || null,
    notes,
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (!env.DB) return json({ error: "release_database_unavailable" }, 503, cors);

    if (url.pathname === "/api/v1/health" && request.method === "GET") {
      try {
        await env.DB.prepare("SELECT 1 AS ok").first();
        return json({ ok: true, service: "calculator-tng-updates" }, 200, cors);
      } catch {
        return json({ ok: false, error: "database_unavailable" }, 503, cors);
      }
    }

    if (url.pathname === "/api/v1/latest" && request.method === "GET") {
      const channel = url.searchParams.get("channel") || "stable";
      if (!["stable", "beta"].includes(channel)) return json({ error: "invalid_channel" }, 400, cors);
      try {
        const row = await env.DB.prepare(
          "SELECT version, channel, published_at, min_supported_version, notes_json FROM releases WHERE channel = ? AND (? = 'beta' OR prerelease IS NULL) ORDER BY major DESC, minor DESC, patch DESC, CASE WHEN prerelease IS NULL THEN 0 ELSE 1 END ASC, published_at DESC LIMIT 1"
        ).bind(channel, channel).first();
        return json({ release: parseRelease(row) }, 200, cors);
      } catch {
        return json({ error: "release_lookup_failed" }, 503, cors);
      }
    }

    if (url.pathname === "/api/v1/releases" && request.method === "GET") {
      const channel = url.searchParams.get("channel") || "stable";
      const rawLimit = Number(url.searchParams.get("limit") || 50);
      const limit = Math.max(1, Math.min(Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 50, 100));
      if (!["stable", "beta"].includes(channel)) return json({ error: "invalid_channel" }, 400, cors);
      try {
        const result = await env.DB.prepare(
          "SELECT version, channel, published_at, min_supported_version, notes_json FROM releases WHERE channel = ? AND (? = 'beta' OR prerelease IS NULL) ORDER BY major DESC, minor DESC, patch DESC, CASE WHEN prerelease IS NULL THEN 0 ELSE 1 END ASC, published_at DESC LIMIT ?"
        ).bind(channel, channel, limit).all();
        return json({ releases: (result.results || []).map(parseRelease) }, 200, cors);
      } catch {
        return json({ error: "release_history_failed" }, 503, cors);
      }
    }

    if (url.pathname === "/api/v1/admin/releases" && request.method === "POST") {
      const auth = request.headers.get("Authorization") || "";
      const supplied = auth.startsWith("Bearer ") ? auth.slice(7) : "";
      if (!env.ADMIN_TOKEN || !supplied || !safeEqual(supplied, env.ADMIN_TOKEN)) {
        return json({ error: "unauthorized" }, 401, cors);
      }

      const contentLength = Number(request.headers.get("Content-Length") || 0);
      if (contentLength > 16384) return json({ error: "payload_too_large" }, 413, cors);
      let rawBody;
      try { rawBody = await request.text(); } catch { return json({ error: "invalid_body" }, 400, cors); }
      if (new TextEncoder().encode(rawBody).length > 16384) return json({ error: "payload_too_large" }, 413, cors);
      let body;
      try { body = JSON.parse(rawBody); } catch { return json({ error: "invalid_json" }, 400, cors); }

      const version = typeof body.version === "string" ? body.version.trim() : "";
      const parts = parseVersion(version);
      const channel = body.channel || "stable";
      const notes = body.notes && typeof body.notes === "object" && !Array.isArray(body.notes) ? body.notes : {};
      if (!parts || !["stable", "beta"].includes(channel) || (channel === "stable" && parts.prerelease)) {
        return json({ error: "invalid_release_metadata" }, 400, cors);
      }
      if (Object.entries(notes).length > 16 || Object.values(notes).some(value => typeof value !== "string" || value.length > 2000)) {
        return json({ error: "invalid_release_notes" }, 400, cors);
      }
      const publishedAt = typeof body.publishedAt === "string" && !Number.isNaN(Date.parse(body.publishedAt))
        ? new Date(body.publishedAt).toISOString()
        : new Date().toISOString();
      const minSupported = typeof body.minSupportedVersion === "string" && parseVersion(body.minSupportedVersion)
        ? body.minSupportedVersion
        : null;

      try {
        await env.DB.prepare(
          "INSERT INTO releases (channel, version, major, minor, patch, prerelease, published_at, min_supported_version, notes_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(channel, version, parts.major, parts.minor, parts.patch, parts.prerelease, publishedAt, minSupported, JSON.stringify(notes)).run();
        return json({ ok: true, release: { version, channel, publishedAt, minSupportedVersion: minSupported, notes } }, 201, cors);
      } catch (error) {
        const message = String(error && error.message || "");
        if (/UNIQUE constraint|unique/i.test(message)) return json({ error: "release_already_exists", version }, 409, cors);
        if (/append-only/i.test(message)) return json({ error: "release_archive_is_append_only" }, 409, cors);
        return json({ error: "release_publish_failed" }, 500, cors);
      }
    }

    return json({ error: "not_found" }, 404, cors);
  },
};