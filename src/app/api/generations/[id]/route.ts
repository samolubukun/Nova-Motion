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

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { url, secret } = getRenderServerConfig();
    const headers: Record<string, string> = {};
    if (secret) headers["X-Render-Secret"] = secret;

    const response = await fetchWithRetry(
      `${url}/generations/${encodeURIComponent(id)}`,
      { method: "GET", headers }
    );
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

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { url, secret } = getRenderServerConfig();
    const headers: Record<string, string> = {};
    if (secret) headers["X-Render-Secret"] = secret;

    const response = await fetch(
      `${url}/generations/${encodeURIComponent(id)}`,
      {
        method: "DELETE",
        headers,
        signal: AbortSignal.timeout(15000),
      }
    );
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
