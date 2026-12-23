import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  const url = process.env.RENDER_SERVER_URL;
  if (!url) {
    return NextResponse.json({ success: false, error: "RENDER_SERVER_URL is not set" }, { status: 500 });
  }
  const { jobId } = await params;
  const body = await req.json().catch(() => ({}));
  const secret = process.env.RENDER_SERVER_SECRET;
  try {
    const res = await fetch(`${url}/render/${encodeURIComponent(jobId)}/approval`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(secret ? { "X-Render-Secret": secret } : {}) },
      body: JSON.stringify({ approved: body?.approved === true }),
      signal: AbortSignal.timeout(15000),
    });
    const data = await res.json().catch(() => ({}));
    return NextResponse.json({ success: res.ok, ...data }, { status: res.status });
  } catch {
    return NextResponse.json({ success: false, error: "Unable to reach the render server." }, { status: 503 });
  }
}
