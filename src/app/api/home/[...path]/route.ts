import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const API_BASE = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:5000"
).replace(/\/+$/, "");

async function fetchWithRetry(url: string, attempts = 2): Promise<Response> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return await fetch(url, {
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
        headers: { Accept: "application/json" },
      });
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const segments = (path || []).filter(Boolean);
  // Guard against /api/v1 being passed twice.
  const cleanSegments =
    segments[0] === "api" && segments[1] === "v1" ? segments.slice(2) : segments;
  const target = `${API_BASE}/api/v1/${cleanSegments.join("/")}${request.nextUrl.search}`;

  try {
    const upstream = await fetchWithRetry(target);
    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("Home API proxy failed:", target, err);
    return Response.json(
      { success: false, message: "Unable to reach the PixelMart API" },
      { status: 502 },
    );
  }
}
