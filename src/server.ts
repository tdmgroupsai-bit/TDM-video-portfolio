import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { indexablePaths } from "./lib/seo";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const WWW_HOST = "www.tdmgroups.com";
const CANONICAL_ORIGIN = "https://tdmgroups.com";

/** "/page/" and "/page//" both name "/page"; "/" stays "/". */
function withoutTrailingSlash(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith("/")
    ? pathname.replace(/\/+$/, "") || "/"
    : pathname;
}

/**
 * One URL per page for search engines: www.tdmgroups.com moves permanently to
 * tdmgroups.com, and "/page/" to "/page" (the router's own redirect for that is
 * a temporary 307).
 *
 * Only a page we actually have is redirected. The domain is crawled for well
 * over a million URLs it never served, and answering "/prize/123/" with a
 * redirect to "/prize/123" made Google fetch each one twice before reaching the
 * 404, and filed them under "Page with redirect" in Search Console. Those are
 * rewritten in place instead, so the 404 comes back on the first request, from
 * the same "Page not found" page as before.
 */
function canonicalize(request: Request): { redirect: Response | null; request: Request } {
  const url = new URL(request.url);
  const path = withoutTrailingSlash(url.pathname);

  if (url.hostname === WWW_HOST) {
    return {
      redirect: Response.redirect(`${CANONICAL_ORIGIN}${path}${url.search}`, 301),
      request,
    };
  }
  if (path === url.pathname) return { redirect: null, request };

  if (indexablePaths.includes(path)) {
    // One leading slash only: "//other.site/" must not become a redirect to
    // //other.site, which browsers read as another host.
    const location = `/${path.replace(/^\/+/, "")}${url.search}`;
    return { redirect: new Response(null, { status: 308, headers: { location } }), request };
  }

  // Never a page here: rewrite rather than redirect, so the 404 needs no second
  // request. Nothing is sent to the browser, so no other host can be reached.
  url.pathname = path;
  return { redirect: null, request: new Request(url, request) };
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const canonical = canonicalize(request);
    if (canonical.redirect) return canonical.redirect;
    request = canonical.request;
    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
