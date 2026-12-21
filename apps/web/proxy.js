import { NextResponse } from "next/server";

// When the API (or its database) is down, every content page would otherwise
// render as "not found". Search engines treat that as the page being gone and
// drop it; a 503 with Retry-After tells them to come back later instead.

const CHECK_TTL_MS = 15_000;
const CHECK_TIMEOUT_MS = 3_000;

const apiOrigin = (() => {
  try {
    return process.env.NEXT_PUBLIC_API_URL
      ? new URL(process.env.NEXT_PUBLIC_API_URL).origin
      : null;
  } catch {
    return null;
  }
})();

let lastCheck = { up: true, at: 0 };
let inFlight = null;

async function probeApi() {
  try {
    const response = await fetch(`${apiOrigin}/health/ready`, {
      cache: "no-store",
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    });
    // A 404 means an older API without the readiness route: it answered, so it is up.
    return response.status < 500;
  } catch {
    return false;
  }
}

async function apiIsUp() {
  if (Date.now() - lastCheck.at < CHECK_TTL_MS) return lastCheck.up;
  inFlight ??= probeApi().then((up) => {
    lastCheck = { up, at: Date.now() };
    inFlight = null;
    return up;
  });
  return inFlight;
}

const UNAVAILABLE_HTML = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>asif.to is temporarily unavailable</title></head><body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0"><main style="text-align:center;padding:24px"><h1>We'll be right back</h1><p>asif.to is temporarily unavailable. Please try again in a few minutes.</p></main></body></html>`;

export async function proxy(request) {
  if (!apiOrigin || !["GET", "HEAD"].includes(request.method)) {
    return NextResponse.next();
  }
  if (await apiIsUp()) return NextResponse.next();

  return new NextResponse(request.method === "HEAD" ? null : UNAVAILABLE_HTML, {
    status: 503,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Retry-After": "300",
      "Cache-Control": "no-store",
    },
  });
}

export const config = {
  // Pages only: skip Next assets, route handlers and files such as robots.txt.
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
