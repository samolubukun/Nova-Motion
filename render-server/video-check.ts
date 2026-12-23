/**
 * Sanity checks on a finished render: length, sound and black frames. Uses the
 * ffmpeg that ships with Remotion. Problems are reported, never thrown.
 */
import { inflateSync } from "node:zlib";
import { RenderInternals } from "@remotion/renderer";

async function run(bin: "ffmpeg" | "ffprobe", args: string[], binary = false) {
  return RenderInternals.callFf({
    bin,
    args,
    indent: false,
    logLevel: "error",
    binariesDirectory: null,
    cancelSignal: undefined,
    options: binary ? { encoding: null as unknown as BufferEncoding } : undefined,
  });
}

/** A frame counts as black only if even its brightest pixel is this dark. */
const BLACK_PEAK = 24;

/** Brightest pixel of an 8-bit grayscale, non-interlaced PNG. */
export function peakLuma(png: Buffer): number | null {
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  const chunks: Buffer[] = [];
  for (let at = 8; at + 8 <= png.length; ) {
    const length = png.readUInt32BE(at);
    if (png.toString("ascii", at + 4, at + 8) === "IDAT") chunks.push(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  if (!chunks.length || png[24] !== 8 || png[25] !== 0) return null;
  const data = inflateSync(Buffer.concat(chunks));
  let previous = new Array<number>(width).fill(0);
  let peak = 0;
  for (let y = 0; y < height; y++) {
    const start = y * (width + 1);
    const filter = data[start];
    const row = new Array<number>(width);
    for (let x = 0; x < width; x++) {
      const left = x ? row[x - 1] : 0;
      const up = previous[x];
      const corner = x ? previous[x - 1] : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      else if (filter === 2) predicted = up;
      else if (filter === 3) predicted = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - corner;
        const [dl, du, dc] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
        predicted = dl <= du && dl <= dc ? left : du <= dc ? up : corner;
      }
      row[x] = (data[start + 1 + x] + predicted) & 255;
      if (row[x] > peak) peak = row[x];
    }
    previous = row;
  }
  return peak;
}

async function isBlackAt(file: string, seconds: number): Promise<boolean> {
  const { stdout } = await run(
    "ffmpeg",
    ["-v", "error", "-ss", seconds.toFixed(2), "-i", file, "-frames:v", "1", "-vf", "scale=64:64,format=gray", "-f", "image2pipe", "-c:v", "png", "-"],
    true
  );
  const png = Buffer.from(stdout as unknown as Buffer);
  if (png.length < 30) return false;
  const peak = peakLuma(png);
  return peak !== null && peak < BLACK_PEAK;
}

/** Seconds of silence (below -50 dB, in stretches of 2s or more). */
export function silentSeconds(log: string, duration: number): number {
  let total = 0;
  const starts = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map((m) => Math.max(0, Number(m[1])));
  const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));
  starts.forEach((start, i) => {
    total += (ends[i] ?? duration) - start;
  });
  return total;
}

export async function checkRenderedVideo(file: string, expectedSeconds: number): Promise<string[]> {
  const issues: string[] = [];
  try {
    const probe = await run("ffprobe", ["-v", "error", "-show_entries", "format=duration:stream=codec_type", "-of", "json", file]);
    const info = JSON.parse(String(probe.stdout)) as { format?: { duration?: string }; streams?: Array<{ codec_type: string }> };
    const duration = Number(info.format?.duration || 0);

    if (Math.abs(duration - expectedSeconds) > Math.max(1, expectedSeconds * 0.05)) {
      issues.push(`The video is ${duration.toFixed(1)}s long but ${expectedSeconds.toFixed(1)}s was expected.`);
    }

    if (!info.streams?.some((s) => s.codec_type === "audio")) {
      issues.push("The video has no audio track.");
    } else {
      const silence = await run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", "silencedetect=n=-50dB:d=2", "-f", "null", "-"]);
      const silent = silentSeconds(String(silence.stderr), duration);
      if (silent > duration * 0.9) issues.push("The video is silent.");
      else if (silent > duration * 0.4) issues.push(`About ${Math.round(silent)}s of the video has no sound.`);
    }

    const points = [0.1, 0.3, 0.5, 0.7, 0.9].map((p) => p * duration);
    const black = [];
    for (const point of points) {
      if (await isBlackAt(file, point)) black.push(point);
    }
    if (black.length) {
      issues.push(`Black frames at ${black.map((t) => `${t.toFixed(1)}s`).join(", ")}.`);
    }
  } catch (err) {
    console.warn("[VideoCheck] Could not check the render:", err instanceof Error ? err.message : err);
  }
  return issues;
}
