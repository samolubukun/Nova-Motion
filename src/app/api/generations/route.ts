import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

function getRenderServerConfig() {
  const url = process.env.RENDER_SERVER_URL;
  const secret = process.env.RENDER_SERVER_SECRET;
  if (!url) {
    throw new Error("RENDER_SERVER_URL environment variable is not set");
  }
  return { url, secret };
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  retries = 3
): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fetch(url, {
        ...init,
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      });
    } catch (err) {
      lastErr = err;
      if (attempt < retries - 1) {
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
  }
  throw lastErr;
}

export async function GET(req: NextRequest) {
  try {
    const { url, secret } = getRenderServerConfig();
    const headers: Record<string, string> = {};
    if (secret) headers["X-Render-Secret"] = secret;

    const search = req.nextUrl.searchParams.toString();
    const target = `${url}/generations${search ? `?${search}` : ""}`;
    const response = await fetchWithRetry(target, { method: "GET", headers });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to connect to render server.",
      },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const { url, secret } = getRenderServerConfig();
    const body = await req.json();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (secret) headers["X-Render-Secret"] = secret;

    const response = await fetch(`${url}/generations`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => ({}));
    return NextResponse.json(data, { status: response.status });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to connect to render server.",
      },
      { status: 503 }
    );
  }
}
