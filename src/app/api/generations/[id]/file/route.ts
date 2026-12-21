import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/** `neon-city-at-night`: the first words of a prompt as an ASCII file name. */
function fileName(prompt: string) {
  const words = prompt.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return words.slice(0, 6).join("-") || "generation";
}

function extensionFor(contentType: string, url: string) {
  if (contentType.startsWith("video/")) return "mp4";
  if (contentType === "audio/mpeg") return "mp3";
  if (contentType.startsWith("audio/")) return contentType.split("/")[1].split(";")[0] || "mp3";
  if (contentType === "image/png") return "png";
  if (contentType === "image/webp") return "webp";
  if (contentType.startsWith("image/")) return "jpg";
  return /\.([a-z0-9]{2,4})(?:\?|$)/i.exec(url)?.[1] ?? "bin";
}

/**
 * The stable address of a generation's result; `?i=` picks one of several.
 * `?download` saves the file named after its prompt instead of showing it.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const base = process.env.RENDER_SERVER_URL;
  if (!base) {
    return NextResponse.json({ error: "RENDER_SERVER_URL is not set" }, { status: 503 });
  }
  const { id } = await params;
  const headers: Record<string, string> = {};
  if (process.env.RENDER_SERVER_SECRET) headers["X-Render-Secret"] = process.env.RENDER_SERVER_SECRET;

  try {
    const metaRes = await fetch(`${base}/generations/${encodeURIComponent(id)}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!metaRes.ok) {
      return NextResponse.json({ error: "Generation not found" }, { status: metaRes.status });
    }
    const { job } = (await metaRes.json()) as {
      job: { prompt?: string; outputs?: Array<{ url: string; contentType: string }> };
    };
    const index = Number(req.nextUrl.searchParams.get("i") ?? 0);
    const output = job.outputs?.[Number.isInteger(index) && index >= 0 ? index : 0];
    if (!output) {
      return NextResponse.json({ error: "This generation has no output yet" }, { status: 404 });
    }

    const download = req.nextUrl.searchParams.has("download");
    const target = new URL(output.url, base).toString();
    const upstream = await fetch(target, { cache: "no-store" });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Output file unavailable" }, { status: 502 });
    }

    const out = new Headers();
    out.set("Content-Type", output.contentType || upstream.headers.get("content-type") || "application/octet-stream");
    const length = upstream.headers.get("content-length");
    if (length) out.set("Content-Length", length);
    if (download) {
      const name = `${fileName(job.prompt ?? "")}.${extensionFor(output.contentType || "", target)}`;
      out.set("Content-Disposition", `attachment; filename="${name}"`);
    }
    return new Response(upstream.body, { status: 200, headers: out });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unable to connect to render server." },
      { status: 503 }
    );
  }
}
