import fs from "node:fs";
import path from "node:path";
import { getVideosDirectory } from "../storage";
import type { GenerationOutput } from "./repo";

function extFromContentType(contentType: string, fallback: string): string {
  const ct = contentType.toLowerCase();
  if (ct.includes("png")) return "png";
  if (ct.includes("webp")) return "webp";
  if (ct.includes("jpeg") || ct.includes("jpg")) return "jpg";
  if (ct.includes("mpeg") || ct.includes("mp3")) return "mp3";
  if (ct.includes("wav")) return "wav";
  if (ct.includes("mp4")) return "mp4";
  if (ct.includes("quicktime")) return "mov";
  return fallback;
}

export async function downloadAndStoreOutput(opts: {
  generationId: string;
  index: number;
  url: string;
  defaultContentType: string;
  defaultExt: string;
}): Promise<GenerationOutput> {
  const baseUrl = (
    process.env.RENDER_SERVER_BASE_URL ||
    `http://localhost:${process.env.RENDER_SERVER_PORT || 3001}`
  ).replace(/\/$/, "");

  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(opts.url, {
        method: "GET",
        signal: AbortSignal.timeout(60000),
      });
      if (!res.ok) {
        throw new Error(`Download failed (${res.status}) for ${opts.url}`);
      }
      const contentType = res.headers.get("content-type") || opts.defaultContentType;
      const ext = extFromContentType(contentType, opts.defaultExt);
      const bytes = Buffer.from(await res.arrayBuffer());

      const dir = path.join(getVideosDirectory(), "generations");
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const filename = `${opts.generationId}-${opts.index}.${ext}`;
      fs.writeFileSync(path.join(dir, filename), bytes);

      return {
        url: `${baseUrl}/videos/generations/${filename}`,
        key: `generations/${filename}`,
        contentType,
      };
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
  }

  throw lastErr instanceof Error ? lastErr : new Error("Failed to store generation output");
}
