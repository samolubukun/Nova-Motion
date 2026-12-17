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
 * NOTE: the public docs do not publish a per-type request schema or the exact
 * `model` string style (short `flux-dev` vs `black-forest-labs/flux-dev`), so:
 *   - RENDERFUL_MODEL_STYLE=short|slug picks the default (short), and a submit
 *     rejected for its model string is retried once with the other style.
 *   - RENDERFUL_MODEL_MAP (JSON) overrides/extends the model map below.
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
  | "text-to-music"
  | "text-to-text";

export interface RenderfulTarget {
  type: RenderfulType;
  /** Full slug as listed on renderful.ai/models, e.g. `bytedance/seedream-4.5`. */
  model: string;
}

/** WaveSpeed model id -> Renderful type + model slug (from renderful.ai/models). */
const MODEL_MAP: Record<string, RenderfulTarget> = {
  // Text-to-image
  "bytedance/seedream-v4": { type: "text-to-image", model: "bytedance/seedream-4" },
  "bytedance/seedream-v4.5": { type: "text-to-image", model: "bytedance/seedream-4.5" },
  "bytedance/seedream-v5.0-lite": { type: "text-to-image", model: "bytedance/seedream-5.0-lite" },
  "bytedance/seedream-v5.0-pro": { type: "text-to-image", model: "bytedance/seedream-5.0-pro" },
  // Image editing
  "bytedance/seedream-v4/edit": { type: "image-to-image", model: "bytedance/seedream-4.5-i2i" },
  "bytedance/seedream-v4.5/edit": { type: "image-to-image", model: "bytedance/seedream-4.5-i2i" },
  "bytedance/seedream-v5.0-lite/edit": { type: "image-to-image", model: "bytedance/seedream-5.0-lite-i2i" },
  "bytedance/seedream-v5.0-pro/edit": { type: "image-to-image", model: "bytedance/seedream-5.0-pro-i2i" },
  // Seedance
  "bytedance/seedance-2.0/text-to-video": { type: "text-to-video", model: "bytedance/seedance-2.0" },
  "bytedance/seedance-2.0/image-to-video": { type: "image-to-video", model: "bytedance/seedance-2.0-i2v" },
  "bytedance/seedance-2.0-fast/text-to-video": { type: "text-to-video", model: "bytedance/seedance-2.0-fast" },
  "bytedance/seedance-2.0-fast/image-to-video": { type: "image-to-video", model: "bytedance/seedance-2.0-fast-i2v" },
  "bytedance/seedance-v1-pro-fast/text-to-video": { type: "text-to-video", model: "bytedance/seedance-1.0-pro-fast" },
  "bytedance/seedance-v1-pro-fast/image-to-video": { type: "image-to-video", model: "bytedance/seedance-1.0-pro-fast-i2v" },
  "bytedance/seedance-v1-pro/text-to-video": { type: "text-to-video", model: "bytedance/seedance-1.0-pro" },
  "bytedance/seedance-v1-pro/image-to-video": { type: "image-to-video", model: "bytedance/seedance-1.0-pro-i2v" },
  // Veo
  "google/veo3.1/text-to-video": { type: "text-to-video", model: "google/google-veo-3.1" },
  "google/veo3.1/image-to-video": { type: "image-to-video", model: "google/google-veo-3.1-i2v" },
  "google/veo3.1-fast/text-to-video": { type: "text-to-video", model: "google/google-veo-3.1-fast" },
  "google/veo3.1-fast/image-to-video": { type: "image-to-video", model: "google/google-veo-3.1-fast-i2v" },
  // Comic Drama uses Wan 2.2 first/last-frame interpolation, which Renderful
  // doesn't list; approximate with Seedance 2.0 Fast i2v (start frame only).
  "wavespeed-ai/wan-2.2/i2v-720p-ultra-fast": { type: "image-to-video", model: "bytedance/seedance-2.0-fast-i2v" },
  // Others
  "x-ai/grok-imagine-video/text-to-video": { type: "text-to-video", model: "xai/grok-imagine-video" },
  "alibaba/happyhorse-1.0/text-to-video": { type: "text-to-video", model: "alibaba/happyhorse-1.0-t2v" },
  // Music (no Lyria on Renderful)
  "google/lyria-3-clip/music": { type: "text-to-music", model: "minimax/music-2.5" },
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
  return loadOverrides()[wavespeedModelId] || MODEL_MAP[wavespeedModelId] || null;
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

  const images = Array.isArray(payload.images)
    ? (payload.images as unknown[]).filter((u): u is string => typeof u === "string")
    : [];
  const image = typeof payload.image === "string" ? payload.image : images[0];
  if (image) body.image_url = image;
  if (images.length) body.images = images;

  if (typeof payload.aspect_ratio === "string") {
    body.aspect_ratio = payload.aspect_ratio;
  } else if (typeof payload.size === "string") {
    const ar = sizeToAspectRatio(payload.size);
    if (ar) body.aspect_ratio = ar;
  }
  if (payload.duration !== undefined) body.duration = payload.duration;
  if (payload.resolution !== undefined) body.resolution = payload.resolution;
  if (payload.generate_audio !== undefined) body.generate_audio = payload.generate_audio;
  if (payload.negative_prompt !== undefined) body.negative_prompt = payload.negative_prompt;
  if (payload.seed !== undefined) body.seed = payload.seed;
  return body;
}

function modelString(slug: string, style: "short" | "slug"): string {
  if (style === "slug") return slug;
  const i = slug.lastIndexOf("/");
  return i >= 0 ? slug.slice(i + 1) : slug;
}

function defaultStyle(): "short" | "slug" {
  return process.env.RENDERFUL_MODEL_STYLE === "slug" ? "slug" : "short";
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
  body: Record<string, unknown>
): Promise<{ predictionId: string; resultUrl: string }> {
  const base = RENDERFUL_BASE_URL();
  const styles: Array<"short" | "slug"> =
    defaultStyle() === "short" ? ["short", "slug"] : ["slug", "short"];

  let lastErr: unknown;
  for (let i = 0; i < styles.length; i++) {
    const payload = { ...body, type: target.type, model: modelString(target.model, styles[i]) };
    console.log(
      `[Renderful] Requesting ${payload.model} (${target.type}): ${JSON.stringify(payload).slice(0, 240)}`
    );
    try {
      const res = await request(`${base}/generations`, payload);
      const task = res.data || res;
      if (!task.id) {
        throw new Error(`Renderful submission response did not contain an id: ${JSON.stringify(res)}`);
      }
      return { predictionId: task.id, resultUrl: `${base}/generations/${task.id}` };
    } catch (err) {
      lastErr = err;
      const e = err as Error & { status?: number };
      const modelRejected =
        (e.status === 400 || e.status === 404 || e.status === 422) && /model/i.test(e.message);
      if (!modelRejected || i === styles.length - 1) throw err;
      console.warn(`[Renderful] Model "${payload.model}" rejected — retrying with ${styles[i + 1]} model id.`);
    }
  }
  throw lastErr;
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
  const model = opts.model || process.env.RENDERFUL_LLM_MODEL || "kimi-k2.5";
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
  if (!text.trim()) throw new Error("Renderful text-to-text returned empty content.");
  return text;
}
