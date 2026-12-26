interface Env {
  ASSETS: Fetcher;
  UPSTREAM_API_ORIGIN?: string;
}

const DEFAULT_UPSTREAM = "https://services.api.ihorcore.com";

async function proxyToApi(request: Request, env: Env, targetPath: string): Promise<Response> {
  const incomingUrl = new URL(request.url);
  const upstreamOrigin = (env.UPSTREAM_API_ORIGIN || DEFAULT_UPSTREAM).replace(/\/+$/, "");
  const targetUrl = `${upstreamOrigin}${targetPath}${incomingUrl.search}`;

  const headers = new Headers(request.headers);
  const cfIp = request.headers.get("CF-Connecting-IP");
  if (cfIp) headers.set("X-Real-IP", cfIp);
  headers.set("X-Forwarded-Host", incomingUrl.hostname);
  headers.set("X-Forwarded-Proto", "https");
  headers.delete("host");

  const init: RequestInit = {
    method: request.method,
    headers,
    redirect: "manual",
  };
  if (request.method !== "GET" && request.method !== "HEAD") {
    init.body = request.body;
  }

  const upstreamRes = await fetch(targetUrl, init);
  const resHeaders = new Headers(upstreamRes.headers);
  resHeaders.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  resHeaders.set("X-Content-Type-Options", "nosniff");
  resHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers: resHeaders,
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/")) {
      const sub = url.pathname.slice("/mcp".length);
      return proxyToApi(request, env, `/v1/paymock/mcp${sub}`);
    }
    if (url.pathname.startsWith("/v1/paymock")) {
      return proxyToApi(request, env, url.pathname);
    }
    return env.ASSETS.fetch(request);
  },
};
