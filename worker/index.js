const ALLOWED_ORIGINS = new Set([
  "https://peramsuneel.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173"
]);
const MODEL = "gemini-3.5-flash-lite";
const rateBuckets = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.startedAt >= 60_000) {
    rateBuckets.set(ip, { startedAt: now, count: 1 });
    return false;
  }
  bucket.count += 1;
  return bucket.count > 20;
}

function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.has(origin) ? origin : "https://peramsuneel.github.io";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json", "Cache-Control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }
    const url = new URL(request.url);
    if (url.pathname !== "/api/chat" || request.method !== "POST") {
      return json({ error: "Not found." }, 404, origin);
    }
    if (!ALLOWED_ORIGINS.has(origin)) {
      return json({ error: "This website origin is not allowed." }, 403, origin);
    }
    const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
    if (isRateLimited(clientIp)) {
      return json({ error: "Too many requests from this connection. Wait one minute and try again." }, 429, origin);
    }
    if (!env.GEMINI_API_KEY) {
      return json({ error: "Gemini API key is not configured on the Cloudflare Worker." }, 503, origin);
    }

    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Invalid JSON request." }, 400, origin); }

    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 12000) {
      return json({ error: "Prompt is required and must be 12,000 characters or fewer." }, 400, origin);
    }
    const history = Array.isArray(body.history) ? body.history : [];
    if (history.length > 40) {
      return json({ error: "Conversation context is too long. Start a new chat or clear some history." }, 400, origin);
    }

    const contents = [];
    for (const item of history) {
      if (!item || !["user", "model"].includes(item.role) || typeof item.text !== "string") continue;
      const text = item.text.trim().slice(0, 20000);
      if (text) contents.push({ role: item.role, parts: [{ text }] });
    }
    contents.push({ role: "user", parts: [{ text: prompt }] });

    try {
      const upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body: JSON.stringify({
            contents,
            generationConfig: { temperature: 0.7, maxOutputTokens: 2048 }
          })
        }
      );
      const result = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const message = result?.error?.message || "Gemini API request failed.";
        const status = upstream.status === 429 ? 429 : upstream.status === 401 || upstream.status === 403 ? 502 : 502;
        return json({ error: message }, status, origin);
      }
      const text = (result?.candidates?.[0]?.content?.parts || [])
        .map((part) => typeof part.text === "string" ? part.text : "")
        .join("")
        .trim();
      if (!text) return json({ error: "Gemini did not return a text response." }, 502, origin);
      return json({ text, model: MODEL }, 200, origin);
    } catch {
      return json({ error: "Could not reach the Gemini API. Check the Worker network connection and try again." }, 502, origin);
    }
  }
};
