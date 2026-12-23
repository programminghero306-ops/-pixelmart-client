import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const API_BASE = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

async function proxy(request: NextRequest, params: Promise<{ path: string[] }>) {
  const { path } = await params;
  const segments = (path || []).filter(Boolean);
  // Guard against /api/v1 being passed twice.
  const cleanSegments =
    segments[0] === "api" && segments[1] === "v1" ? segments.slice(2) : segments;
  const target = `${API_BASE}/api/v1/${cleanSegments.join("/")}${request.nextUrl.search}`;

  const headers: Record<string, string> = { Accept: "application/json" };
  const auth = request.headers.get("authorization");
  if (auth) headers["Authorization"] = auth;
  const contentType = request.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;

  let body: string | undefined;
  if (!["GET", "HEAD"].includes(request.method)) {
    body = await request.text();
  }

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(20000),
    });
    const responseHeaders = new Headers();
    for (const name of [
      "content-type",
      "content-disposition",
      "location",
      "x-content-type-options",
    ]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    if (!responseHeaders.has("content-type") && upstream.status < 300) {
      responseHeaders.set("Content-Type", "application/json; charset=utf-8");
    }
    responseHeaders.set("Cache-Control", upstream.headers.get("cache-control") || "no-store");

    if (upstream.status >= 300 && upstream.status < 400) {
      return new Response(null, { status: upstream.status, headers: responseHeaders });
    }
    const buffer = await upstream.arrayBuffer();
    return new Response(buffer, { status: upstream.status, headers: responseHeaders });
  } catch (err) {
    console.error("API proxy failed:", target, err);
    return Response.json(
      { success: false, message: "Unable to reach the PixelMart API" },
      { status: 502 },
    );
  }
}

export async function GET(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, ctx.params);
}
export async function POST(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, ctx.params);
}
export async function PATCH(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, ctx.params);
}
export async function DELETE(request: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(request, ctx.params);
}
