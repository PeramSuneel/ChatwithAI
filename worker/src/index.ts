interface Env {
  APP_ENV: string;
  ALLOWED_ORIGIN?: string;
  OPENAI_API_KEY?: string;
  GEMINI_API_KEY?: string;
  ANTHROPIC_API_KEY?: string;
  XAI_API_KEY?: string;
}

const PROVIDERS = ["openai", "gemini", "claude", "grok"] as const;
const MAX_PROMPT_LENGTH = 12000;

function json(data: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

function corsHeaders(request: Request, env: Env): HeadersInit {
  const origin = request.headers.get("Origin") ?? "";
  const allowed = new Set(["http://localhost:5173", "http://127.0.0.1:5173"]);
  if (env.ALLOWED_ORIGIN) allowed.add(env.ALLOWED_ORIGIN);
  const headers: Record<string, string> = {
    "Vary": "Origin",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };
  if (allowed.has(origin)) headers["Access-Control-Allow-Origin"] = origin;
  return headers;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const headers = corsHeaders(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      return json({ status: "ok", service: "chatwithai-api" }, 200, headers);
    }

    if (url.pathname !== "/api/compare") return json({ error: "Not found" }, 404, headers);
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, headers);

    const contentLength = Number(request.headers.get("Content-Length") ?? "0");
    if (contentLength > 16000) return json({ error: "Request too large" }, 413, headers);

    let body: { prompt?: unknown };
    try {
      body = await request.json() as { prompt?: unknown };
    } catch {
      return json({ error: "Invalid JSON body" }, 400, headers);
    }

    if (typeof body.prompt !== "string" || !body.prompt.trim()) {
      return json({ error: "A non-empty prompt is required" }, 400, headers);
    }
    if (body.prompt.length > MAX_PROMPT_LENGTH) {
      return json({ error: `Prompt must be ${MAX_PROMPT_LENGTH} characters or fewer` }, 413, headers);
    }

    // Provider adapters are added in the next implementation stage. Never fabricate answers.
    const secretByProvider: Record<(typeof PROVIDERS)[number], string | undefined> = {
      openai: env.OPENAI_API_KEY,
      gemini: env.GEMINI_API_KEY,
      claude: env.ANTHROPIC_API_KEY,
      grok: env.XAI_API_KEY
    };
    const results = Object.fromEntries(PROVIDERS.map((provider) => [
      provider,
      {
        status: "error",
        error: secretByProvider[provider]
          ? "Provider adapter is not installed yet."
          : "Provider API key is not configured."
      }
    ]));

    return json({ results, note: "No provider response was generated." }, 200, headers);
  }
};
