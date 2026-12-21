import { fetchArrayBuffer } from "./http";
import { studioRenderfulMap } from "./catalog/renderful-map";
/**
 * Renderful (https://renderful.ai) API client.
 *
 * Docs (https://renderful.ai/docs): a single unified endpoint for every model.
 *   POST {base}/generations        { type, model, prompt, ...media params, webhook_url? }
 *   GET  {base}/generations/:id    -> { id, status, outputs, error, ... }
 * Auth: `Authorization: Bearer <key>` (sk_ / vega_ developer keys, rf_ agent keys).
 * Status values: queued | processing | completed | failed.
 * Media inputs must be public http(s) URLs (image_url, video_url, audio_url, images[]).
 *
 * Renderful is used as a drop-in alternative to WaveSpeed: the pipelines keep
 * calling WaveSpeed-style model ids and `WavespeedClient` (see wavespeed.ts)
 * translates them through `toRenderfulRequest` when Renderful is selected.
 *
 * Model ids are the catalog `id` values from GET {base}/models (public), which
 * is also what the OpenAPI `model` enum lists (e.g. `seedream-4.5`,
 * `seedance-2.0-i2v`, `google-veo-3.1-i2v`). Per-model capabilities
 * (aspect_ratios / resolutions / durations) are read from that same catalog and
 * every request is snapped to what the chosen model accepts.
 * RENDERFUL_MODEL_MAP (JSON) overrides/extends the map below.
 */

export const RENDERFUL_BASE_URL = () =>
  (process.env.RENDERFUL_BASE_URL || "https://api.renderful.ai/api/v1").replace(/\/+$/, "");

export function hasRenderfulKey(): boolean {
  return Boolean(process.env.RENDERFUL_API_KEY);
}

export function isRenderfulUrl(url: string): boolean {
  return url.startsWith(RENDERFUL_BASE_URL());
}

export type RenderfulType =
  | "text-to-image"
  | "image-to-image"
  | "text-to-video"
  | "image-to-video"
  | "video-to-video"
  | "reference-to-video"
  | "text-to-audio"
  | "text-to-music"
  | "text-to-text";

export interface RenderfulTarget {
  type: RenderfulType;
  /** Catalog id from GET /models, e.g. `seedream-4.5`. */
  model: string;
}

/** WaveSpeed model id -> Renderful type + catalog model id (verified against GET /models). */
const MODEL_MAP: Record<string, RenderfulTarget> = {
  // Text-to-image
  "bytedance/seedream-v4": { type: "text-to-image", model: "seedream-4" },
  "bytedance/seedream-v4.5": { type: "text-to-image", model: "seedream-4.5" },
  "bytedance/seedream-v5.0-lite": { type: "text-to-image", model: "seedream-5.0-lite" },
  "bytedance/seedream-v5.0-pro": { type: "text-to-image", model: "seedream-5.0-pro" },
  // Image editing (reference-locked scene/keyframe images)
  "bytedance/seedream-v4/edit": { type: "image-to-image", model: "seedream-4.5-i2i" },
  "bytedance/seedream-v4.5/edit": { type: "image-to-image", model: "seedream-4.5-i2i" },
  "bytedance/seedream-v5.0-lite/edit": { type: "image-to-image", model: "seedream-5.0-lite-i2i" },
  "bytedance/seedream-v5.0-pro/edit": { type: "image-to-image", model: "seedream-5.0-pro-i2i" },
  // Seedance
  "bytedance/seedance-2.0/text-to-video": { type: "text-to-video", model: "seedance-2.0-t2v" },
  "bytedance/seedance-2.0/image-to-video": { type: "image-to-video", model: "seedance-2.0-i2v" },
  "bytedance/seedance-2.0-fast/text-to-video": { type: "text-to-video", model: "seedance-2.0-fast-t2v" },
  "bytedance/seedance-2.0-fast/image-to-video": { type: "image-to-video", model: "seedance-2.0-fast-i2v" },
  "bytedance/seedance-v1-pro-fast/text-to-video": { type: "text-to-video", model: "seedance-1.0-pro-fast" },
  "bytedance/seedance-v1-pro-fast/image-to-video": { type: "image-to-video", model: "seedance-1.0-pro-fast-i2v" },
  "bytedance/seedance-v1-pro/text-to-video": { type: "text-to-video", model: "seedance-1.0-pro" },
  "bytedance/seedance-v1-pro/image-to-video": { type: "image-to-video", model: "seedance-1.0-pro-i2v" },
  // Veo
  "google/veo3.1/text-to-video": { type: "text-to-video", model: "google-veo-3.1" },
  "google/veo3.1/image-to-video": { type: "image-to-video", model: "google-veo-3.1-i2v" },
  "google/veo3.1-fast/text-to-video": { type: "text-to-video", model: "google-veo-3.1-fast" },
  "google/veo3.1-fast/image-to-video": { type: "image-to-video", model: "google-veo-3.1-fast-i2v" },
  // Comic Drama uses Wan first/last-frame interpolation; Wan 2.7 i2v is the
  // Renderful model that lists first/last-frame support.
  "wavespeed-ai/wan-2.2/i2v-720p-ultra-fast": { type: "image-to-video", model: "wan-2.7-i2v" },
  // HappyWan (WaveSpeed-only) -> closest Renderful equivalent (Wan 2.7: first/last frame, 720p/1080p)
  "alibaba/happywan/image-to-video": { type: "image-to-video", model: "wan-2.7-i2v" },
  "alibaba/happywan/text-to-video": { type: "text-to-video", model: "wan-2.7-t2v" },
  // Others
  "x-ai/grok-imagine-video/text-to-video": { type: "text-to-video", model: "grok-imagine-video" },
  "x-ai/grok-imagine-video/image-to-video": { type: "image-to-video", model: "grok-imagine-video-i2v" },
  "alibaba/happyhorse-1.0/text-to-video": { type: "text-to-video", model: "happyhorse-1.0-t2v" },
  "alibaba/happyhorse-1.0/image-to-video": { type: "image-to-video", model: "happyhorse-1.0-i2v" },
  // Lip-sync (video + audio in)
  "sync/lipsync-2": { type: "video-to-video", model: "kling-lipsync" },
  // Music (no Lyria on Renderful)
  "google/lyria-3-clip/music": { type: "text-to-music", model: "music-2.5" },
};

function loadOverrides(): Record<string, RenderfulTarget> {
  const raw = process.env.RENDERFUL_MODEL_MAP;
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, RenderfulTarget>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    console.warn("[Renderful] RENDERFUL_MODEL_MAP is not valid JSON — ignoring.");
    return {};
  }
}

/** Resolve a WaveSpeed model id to a Renderful target, or null if unsupported. */
export function mapModelToRenderful(wavespeedModelId: string): RenderfulTarget | null {
  return (
    loadOverrides()[wavespeedModelId] ||
    MODEL_MAP[wavespeedModelId] ||
    studioRenderfulMap()[wavespeedModelId] ||
    null
  );
}

const KNOWN_RATIOS: Array<[string, number]> = [
  ["9:16", 9 / 16],
  ["16:9", 16 / 9],
  ["1:1", 1],
  ["4:3", 4 / 3],
  ["3:4", 3 / 4],
  ["21:9", 21 / 9],
];

/** "1920*1080" -> "16:9" (closest known ratio). */
export function sizeToAspectRatio(size: string): string | undefined {
  const m = /^(\d+)\s*[*x]\s*(\d+)$/i.exec(size);
  if (!m) return undefined;
  const ratio = Number(m[1]) / Number(m[2]);
  if (!isFinite(ratio) || ratio <= 0) return undefined;
  return KNOWN_RATIOS.reduce((best, cur) =>
    Math.abs(cur[1] - ratio) < Math.abs(best[1] - ratio) ? cur : best
  )[0];
}

/**
 * Translate a WaveSpeed-style payload into a Renderful generation request body
 * (without the `model` string, which is style-dependent and added at submit).
 */
export function toRenderfulBody(
  type: RenderfulType,
  payload: Record<string, unknown>
): Record<string, unknown> {
  const body: Record<string, unknown> = { type };
  if (typeof payload.prompt === "string") body.prompt = payload.prompt;
  // Text-to-speech: WaveSpeed sends `text` + `voice_id`. Renderful's TTS voice
  // parameter name is not published, so `voice` is a best-effort guess; the
  // provider's error text is surfaced if it differs.
  if (typeof payload.text === "string" && body.prompt === undefined) body.prompt = payload.text;
  if (typeof payload.voice_id === "string") body.voice = payload.voice_id;
  // Multi-reference video input (Seedance/Wan reference-to-video, video edit).
  if (Array.isArray(payload.reference_images)) {
    const refs = (payload.reference_images as unknown[]).filter((u): u is string => typeof u === "string");
    if (refs.length) body.images = refs;
  }

  const images = Array.isArray(payload.images)
    ? (payload.images as unknown[]).filter((u): u is string => typeof u === "string")
    : [];
  const image = typeof payload.image === "string" ? payload.image : images[0];
  if (image) body.image_url = image;
  if (images.length) body.images = images;

  if (typeof payload.video === "string") body.video_url = payload.video;
  if (typeof payload.audio === "string") body.audio_url = payload.audio;
  // First/last-frame interpolation (documented on the model pages, not in the generic schema).
  const lastImage = payload.last_image ?? payload.end_image;
  if (typeof lastImage === "string") body.end_image_url = lastImage;

  if (typeof payload.aspect_ratio === "string") {
    body.aspect_ratio = payload.aspect_ratio;
  } else if (typeof payload.size === "string") {
    const ar = sizeToAspectRatio(payload.size);
    if (ar) body.aspect_ratio = ar;
  }
  // Original WIDTH*HEIGHT request, used by normalizeForModel for size-style models.
  if (typeof payload.size === "string") body._size = payload.size;
  if (payload.duration !== undefined) body.duration = payload.duration;
  if (payload.resolution !== undefined) body.resolution = payload.resolution;
  if (payload.generate_audio !== undefined) body.generate_audio = payload.generate_audio;
  if (payload.negative_prompt !== undefined) body.negative_prompt = payload.negative_prompt;
  if (payload.seed !== undefined) body.seed = payload.seed;
  return body;
}

// ---------------------------------------------------------------------------
// Model catalog (public GET /models) — used to snap requests to each model's
// supported aspect ratios / resolutions / durations.
// ---------------------------------------------------------------------------
interface Capabilities {
  aspect_ratios?: string[];
  resolutions?: string[];
  durations?: number[];
}

let catalogCache: { at: number; byId: Map<string, Capabilities> } | null = null;

async function getCapabilities(modelId: string): Promise<Capabilities | undefined> {
  const TTL = 10 * 60 * 1000;
  if (!catalogCache || Date.now() - catalogCache.at > TTL) {
    try {
      const res = await fetch(`${RENDERFUL_BASE_URL()}/models`, { signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as { models?: Array<{ id: string; capabilities?: Capabilities }> };
      const byId = new Map<string, Capabilities>();
      for (const m of data.models || []) byId.set(m.id, m.capabilities || {});
      catalogCache = { at: Date.now(), byId };
    } catch (err) {
      console.warn(`[Renderful] Could not load model catalog (${err instanceof Error ? err.message : err}) — sending unnormalized parameters.`);
      return undefined;
    }
  }
  return catalogCache.byId.get(modelId);
}

function nearestNumber(value: number, allowed: number[]): number {
  return allowed.reduce((best, cur) => (Math.abs(cur - value) < Math.abs(best - value) ? cur : best));
}

function ratioValue(ar: string): number | undefined {
  const m = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(ar);
  return m ? Number(m[1]) / Number(m[2]) : undefined;
}

/** Snap a request body to what the model's catalog entry says it accepts. Exported for tests. */
export function normalizeForModel(
  type: RenderfulType,
  body: Record<string, unknown>,
  caps: Capabilities | undefined
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...body };
  const size = typeof out._size === "string" ? out._size : undefined;
  delete out._size;
  if (!caps) return out;

  // aspect ratio
  if (caps.aspect_ratios?.length) {
    const wanted = typeof out.aspect_ratio === "string" ? out.aspect_ratio : undefined;
    if (wanted) {
      const exact = caps.aspect_ratios.find((a) => a.toLowerCase() === wanted.toLowerCase());
      if (exact) out.aspect_ratio = exact;
      else {
        const w = ratioValue(wanted);
        const numeric = caps.aspect_ratios.filter((a) => ratioValue(a) !== undefined);
        if (w !== undefined && numeric.length) {
          out.aspect_ratio = numeric.reduce((b, c) =>
            Math.abs((ratioValue(c) as number) - w) < Math.abs((ratioValue(b) as number) - w) ? c : b
          );
        } else delete out.aspect_ratio;
      }
    }
  } else {
    // Model has no aspect_ratio control (resolution/size-driven models).
    delete out.aspect_ratio;
  }

  // resolution
  if (caps.resolutions?.length) {
    const sizeLike = caps.resolutions.every((r) => /^\d+\*\d+$/.test(r));
    if (sizeLike) {
      // Seedream 4 / 4.5 / 5.0-lite: the resolution list is a set of WIDTH*HEIGHT sizes.
      const wantedAr =
        (size && ratioValue(sizeToAspectRatio(size) || "")) ||
        (typeof body.aspect_ratio === "string" ? ratioValue(body.aspect_ratio) : undefined) ||
        1;
      const area = size ? size.split("*").reduce((a, n) => a * Number(n), 1) : 0;
      const scored = caps.resolutions.map((r) => {
        const [w, h] = r.split("*").map(Number);
        return { r, arDiff: Math.abs(w / h - (wantedAr as number)), areaDiff: Math.abs(w * h - area) };
      });
      scored.sort((a, b) => a.arDiff - b.arDiff || a.areaDiff - b.areaDiff);
      out.resolution = scored[0].r;
    } else if (typeof out.resolution === "string") {
      const wanted = out.resolution;
      const exact = caps.resolutions.find((r) => r.toLowerCase() === wanted.toLowerCase());
      if (exact) out.resolution = exact;
      else {
        const num = (r: string) => parseInt(r, 10) || 0;
        out.resolution = caps.resolutions.reduce((b, c) =>
          Math.abs(num(c) - num(wanted)) < Math.abs(num(b) - num(wanted)) ? c : b
        );
      }
    } else if (type === "text-to-image" || type === "image-to-image") {
      // "1K" / "2K" style image models: pick by requested pixel count.
      const area = size ? size.split("*").reduce((a, n) => a * Number(n), 1) : 0;
      const k = caps.resolutions.map((r) => ({ r, n: parseInt(r, 10) || 1 }));
      k.sort((a, b) => a.n - b.n);
      out.resolution = (area > 1_500_000 ? k[k.length - 1] : k[0]).r;
    }
  } else {
    delete out.resolution;
  }

  // duration
  if (caps.durations?.length) {
    if (typeof out.duration === "number") out.duration = nearestNumber(Math.round(out.duration), caps.durations);
  } else if (type !== "text-to-video" && type !== "image-to-video") {
    delete out.duration;
  }
  return out;
}

interface RenderfulResponse {
  id?: string;
  status?: string;
  outputs?: unknown;
  output?: unknown;
  text?: string;
  error?: unknown;
  data?: RenderfulResponse;
}

function headers(): Record<string, string> {
  const key = process.env.RENDERFUL_API_KEY;
  if (!key) throw new Error("RENDERFUL_API_KEY environment variable is not set.");
  return { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
}

async function request(url: string, body?: unknown): Promise<RenderfulResponse> {
  const res = await fetch(url, {
    method: body ? "POST" : "GET",
    headers: headers(),
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(60000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new Error(`Renderful API error ${res.status}: ${text}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return (await res.json()) as RenderfulResponse;
}

/** Submit a generation. Returns the poll URL (same shape pollRenderful expects). */
export async function submitRenderful(
  target: RenderfulTarget,
  rawBody: Record<string, unknown>
): Promise<{ predictionId: string; resultUrl: string }> {
  const base = RENDERFUL_BASE_URL();
  const caps = await getCapabilities(target.model);
  const payload = { ...normalizeForModel(target.type, rawBody, caps), type: target.type, model: target.model };
  console.log(`[Renderful] Requesting ${payload.model} (${target.type}): ${JSON.stringify(payload).slice(0, 240)}`);
  const res = await request(`${base}/generations`, payload);
  const task = res.data || res;
  if (!task.id) {
    throw new Error(`Renderful submission response did not contain an id: ${JSON.stringify(res)}`);
  }
  return { predictionId: task.id, resultUrl: `${base}/generations/${task.id}` };
}

function extractUrls(value: unknown): string[] {
  if (!value) return [];
  const arr = Array.isArray(value) ? value : [value];
  const urls: string[] = [];
  for (const item of arr) {
    if (typeof item === "string") urls.push(item);
    else if (item && typeof item === "object") {
      const o = item as Record<string, unknown>;
      const u = o.url || o.video_url || o.image_url || o.audio_url;
      if (typeof u === "string") urls.push(u);
    }
  }
  return urls;
}

function describeError(error: unknown): string {
  if (!error) return "Unknown prediction error";
  if (typeof error === "string") return error;
  const o = error as Record<string, unknown>;
  return typeof o.message === "string" ? o.message : JSON.stringify(error);
}

/** Poll a generation until it completes. Returns output URLs. */
export async function pollRenderful(
  resultUrl: string,
  intervalMs = 5000,
  timeoutMs = 600000
): Promise<string[]> {
  const result = await pollRenderfulRaw(resultUrl, intervalMs, timeoutMs);
  const urls = extractUrls(result.outputs ?? result.output);
  if (!urls.length) {
    throw new Error(`Renderful generation completed but returned no outputs: ${JSON.stringify(result)}`);
  }
  return urls;
}

async function pollRenderfulRaw(
  resultUrl: string,
  intervalMs: number,
  timeoutMs: number
): Promise<RenderfulResponse> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const body = await request(resultUrl);
    const result = body.data || body;
    const status = (result.status || "").toLowerCase();
    if (status === "completed" || status === "succeeded" || status === "success") return result;
    if (status === "failed" || status === "error" || status === "cancelled" || status === "canceled") {
      throw new Error(`Renderful generation failed: ${describeError(result.error)} (status: ${status})`);
    }
    // queued | processing | pending | created -> keep waiting
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error(`Renderful generation timed out after ${timeoutMs / 1000} seconds.`);
}

/** Text generation through Renderful's unified `text-to-text` type. */
export async function renderfulChat(opts: {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
  model?: string;
  timeoutMs?: number;
}): Promise<string> {
  const model = opts.model || process.env.RENDERFUL_LLM_MODEL || "gemini-2.5-flash";
  const { resultUrl } = await submitRenderful(
    { type: "text-to-text", model },
    {
      prompt: opts.user,
      system_prompt: opts.system,
      temperature: opts.temperature ?? 0.7,
      max_tokens: opts.maxTokens ?? 4096,
    }
  );
  const result = await pollRenderfulRaw(resultUrl, 2000, opts.timeoutMs ?? 120000);
  const out = result.outputs ?? result.output ?? result.text;
  const first = Array.isArray(out) ? out[0] : out;
  const text =
    typeof first === "string"
      ? first
      : first && typeof first === "object"
        ? String((first as Record<string, unknown>).text ?? (first as Record<string, unknown>).content ?? "")
        : "";
  // Renderful documents that text-to-text output "points to a generated text
  // artifact URL", so fetch the artifact when the output is a bare URL.
  let resolved = text.trim();
  if (/^https?:\/\/\S+$/.test(resolved)) {
    const buf = await fetchArrayBuffer(resolved, 30000);
    resolved = Buffer.from(buf).toString("utf8").trim();
  }
  if (!resolved) throw new Error("Renderful text-to-text returned empty content.");
  return resolved;
}
