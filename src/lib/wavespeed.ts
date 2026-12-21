/**
 * WaveSpeed API client — AI text-to-video (Seedance) and music (Lyria) generation.
 * Ported from the Text-To-Video-AI project's `utility/wavespeed_client.py`.
 *
 * The video model is read from `WAVESPEED_VIDEO_MODEL` and defaults to
 * `bytedance/seedance-v1-pro-fast/text-to-video` ($0.06/run — the cheapest
 * Seedance variant on WaveSpeed, still decent quality).
 *
 * Provider routing: this client is the single media entry point for every
 * pipeline. It talks to WaveSpeed and/or Renderful (MEDIA_PROVIDER=auto|
 * wavespeed|renderful; auto = every provider with an API key, WaveSpeed first).
 * Models are always addressed by their WaveSpeed id; for Renderful they are
 * translated via renderful.ts. If the first provider fails to accept a job, the
 * next one is tried. `pollPrediction` routes by the result URL.
 */

import {
  hasRenderfulKey,
  isRenderfulUrl,
  mapModelToRenderful,
  pollRenderful,
  submitRenderful,
  toRenderfulBody,
} from "./renderful";

// HappyWan 1.0 (Alibaba): 2-45s clips, 480p-1080p, native audio included, ~$0.05-0.20/s.
// The old default (Seedance 1.0 Pro Fast) is being retired on WaveSpeed.
export const WAVESPEED_VIDEO_MODEL = () =>
  process.env.WAVESPEED_VIDEO_MODEL || "alibaba/happywan/text-to-video";

/**
 * Image-to-video model for the narrated modes (Whiteboard, Vox, Zack D,
 * Stickman) — they add their own voiceover, so they don't need Seedance's
 * (pricier) native audio. Precedence: per-pipeline override, then
 * NARRATED_I2V_MODEL, then HappyWan 1.0 image-to-video (~$0.48 per 5s 720p
 * clip vs ~$1.08 for Seedance 2.0).
 */
export const narratedI2VModel = (pipelineOverride?: string): string =>
  pipelineOverride || process.env.NARRATED_I2V_MODEL || "alibaba/happywan/image-to-video";

export const WAVESPEED_BASE_URL = "https://api.wavespeed.ai";

interface WavespeedTask {
  id?: string;
  urls?: { get?: string };
  status?: string;
  outputs?: string[];
  error?: string;
}

type WavespeedResponse = WavespeedTask & { data?: WavespeedTask };

type Provider = "wavespeed" | "renderful";

export function mediaProviders(): Provider[] {
  const available: Provider[] = [];
  if (process.env.WAVESPEED_API_KEY) available.push("wavespeed");
  if (hasRenderfulKey()) available.push("renderful");
  const pinned = process.env.MEDIA_PROVIDER;
  if (pinned === "wavespeed" || pinned === "renderful") {
    return available.includes(pinned)
      ? [pinned, ...available.filter((p) => p !== pinned)]
      : available;
  }
  return available;
}

export class WavespeedClient {
  private providers: Provider[];
  private headers: Record<string, string>;

  constructor() {
    this.providers = mediaProviders();
    if (!this.providers.length) {
      throw new Error(
        "No media provider configured: set WAVESPEED_API_KEY and/or RENDERFUL_API_KEY in your .env.local file."
      );
    }
    this.headers = {
      Authorization: `Bearer ${process.env.WAVESPEED_API_KEY || ""}`,
      "Content-Type": "application/json",
    };
  }

  private async requestJson(
    url: string,
    data?: unknown
  ): Promise<WavespeedResponse> {
    const response = await fetch(url, {
      method: data ? "POST" : "GET",
      headers: this.headers,
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(60000),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`WaveSpeed API error ${response.status}: ${text}`);
    }

    return response.json() as Promise<WavespeedResponse>;
  }

  /**
   * Submit a generation job and return the prediction id plus its result URL.
   */
  private async submit(
    endpoint: string,
    payload: Record<string, unknown>
  ): Promise<{ predictionId: string; resultUrl: string }> {
    const body = await this.requestJson(`${WAVESPEED_BASE_URL}${endpoint}`, payload);
    const task = body.data || body;
    const predictionId = task.id;
    if (!predictionId) {
      throw new Error(
        `WaveSpeed submission response did not contain a prediction id: ${JSON.stringify(body)}`
      );
    }
    const resultUrl =
      task.urls?.get ||
      `${WAVESPEED_BASE_URL}/api/v3/predictions/${predictionId}/result`;
    return { predictionId, resultUrl };
  }

  /**
   * Route a WaveSpeed-style request (model id + payload) to the configured
   * providers, falling back to the next one if a provider rejects or cannot
   * serve the model.
   */
  private async route(
    modelId: string,
    payload: Record<string, unknown>
  ): Promise<{ predictionId: string; resultUrl: string }> {
    const errors: string[] = [];
    for (const provider of this.providers) {
      try {
        if (provider === "wavespeed") {
          return await this.submit(`/api/v3/${modelId}`, payload);
        }
        const target = mapModelToRenderful(modelId);
        if (!target) {
          throw new Error(`no Renderful equivalent for model "${modelId}" (set RENDERFUL_MODEL_MAP to add one)`);
        }
        return await submitRenderful(target, toRenderfulBody(target.type, payload));
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`${provider}: ${msg}`);
        console.warn(`[Media] ${provider} could not run ${modelId}: ${msg}`);
      }
    }
    throw new Error(`All media providers failed for ${modelId} — ${errors.join(" | ")}`);
  }

  /**
   * Trigger any WaveSpeed model by its full model id (e.g.
   * `google/veo3.1/text-to-video`, `x-ai/grok-imagine-video/image-to-video`).
   * Used by the UGC mode to drive any model from the shared model registry.
   */
  async triggerModel(modelId: string, payload: Record<string, unknown>) {
    console.log(
      `[WaveSpeed] Requesting ${modelId}: ${JSON.stringify(payload).slice(0, 240)}`
    );
    return this.route(modelId, payload);
  }

  /**
   * Trigger a text-to-video generation (defaults to Seedance v1 Pro Fast).
   * Payload matches the WaveSpeed docs example for this model.
   * Duration is clamped to the model's supported 3-10s range.
   */
  async triggerVideo(prompt: string, aspectRatio = "16:9", durationSec = 5) {
    const model = WAVESPEED_VIDEO_MODEL();
    const resolution = process.env.WAVESPEED_VIDEO_RESOLUTION || "480p";
    const duration = Math.min(10, Math.max(3, durationSec));
    console.log(
      `[WaveSpeed] Requesting ${model} video: prompt='${prompt}', aspect_ratio='${aspectRatio}', resolution='${resolution}', duration=${duration}s`
    );
    return this.route(model, {
      prompt,
      aspect_ratio: aspectRatio,
      resolution,
      duration,
    });
  }

  /**
   * Trigger a text-to-image generation (e.g. Seedream portraits/frames).
   * `size` uses the WaveSpeed "WIDTH*HEIGHT" format (e.g. "1024*1024").
   * The model can be overridden via WAVESPEED_IMAGE_MODEL or passed directly.
   */
  async triggerImage(prompt: string, size = "2048*2048", model?: string) {
    const selectedModel = model || process.env.WAVESPEED_IMAGE_MODEL || "bytedance/seedream-v4.5";
    console.log(
      `[WaveSpeed] Requesting ${selectedModel} image: size='${size}', prompt='${prompt.slice(0, 120)}...'`
    );
    return this.route(selectedModel, {
      prompt,
      size,
    });
  }

  /**
   * Trigger an image-to-video generation from a first-frame image (Seedance 2.0).
   * Payload matches the WaveSpeed docs example for image-to-video models.
   * The model can be overridden via WAVESPEED_I2V_MODEL or passed directly.
   */
  async triggerImageToVideo(prompt: string, imageUrl: string, durationSec = 5, resolution = "720p", model?: string) {
    const selectedModel = model || process.env.WAVESPEED_I2V_MODEL || "bytedance/seedance-2.0/image-to-video";
    const duration = Math.min(15, Math.max(4, durationSec));
    console.log(
      `[WaveSpeed] Requesting ${selectedModel} image-to-video: duration=${duration}s, resolution='${resolution}', prompt='${prompt.slice(0, 120)}...'`
    );
    return this.route(selectedModel, {
      prompt,
      image: imageUrl,
      duration,
      resolution,
      generate_audio: true,
    });
  }

  /**
   * Studio operation: generate video (t2v / i2v / r2v) using exact WaveSpeed bodies.
   */
  async generateVideo(opts: {
    modelId: string;
    prompt: string;
    duration?: number;
    aspectRatio?: string;
    resolution?: string;
    audio?: boolean;
    image?: string;
    endImage?: string;
    references?: string[];
    referenceVideos?: string[];
  }) {
    const payload: Record<string, unknown> = {
      prompt: opts.prompt,
    };
    if (opts.aspectRatio) payload.aspect_ratio = opts.aspectRatio;
    if (opts.resolution) payload.resolution = opts.resolution;
    if (typeof opts.duration === "number") payload.duration = opts.duration;
    if (typeof opts.audio === "boolean") payload.generate_audio = opts.audio;
    if (opts.image) payload.image = opts.image;
    if (opts.endImage) payload.last_image = opts.endImage;
    if (opts.references && opts.references.length > 0) {
      payload.reference_images = opts.references;
    }
    if (opts.referenceVideos && opts.referenceVideos.length > 0) {
      payload.reference_videos = opts.referenceVideos;
    }
    console.log(
      `[WaveSpeed] generateVideo ${opts.modelId}: ${JSON.stringify(payload).slice(0, 240)}`
    );
    return this.route(opts.modelId, payload);
  }

  /**
   * Studio operation: edit video (motion transfer / object swap).
   */
  async editVideo(opts: {
    modelId: string;
    prompt: string;
    video: string;
    references?: string[];
    resolution?: string;
    generateAudio?: boolean;
  }) {
    const payload: Record<string, unknown> = {
      prompt: opts.prompt,
      video: opts.video,
    };
    if (opts.references && opts.references.length > 0) {
      payload.reference_images = opts.references;
    }
    if (opts.resolution) payload.resolution = opts.resolution;
    if (typeof opts.generateAudio === "boolean") {
      payload.generate_audio = opts.generateAudio;
    }
    console.log(
      `[WaveSpeed] editVideo ${opts.modelId}: ${JSON.stringify(payload).slice(0, 240)}`
    );
    return this.route(opts.modelId, payload);
  }

  /**
   * Studio operation: generate or edit image.
   */
  async generateImage(opts: {
    modelId: string;
    prompt: string;
    aspectRatio?: string;
    size?: string;
    references?: string[];
  }) {
    const payload: Record<string, unknown> = {
      prompt: opts.prompt,
    };
    if (opts.size) payload.size = opts.size;
    else if (opts.aspectRatio) payload.aspect_ratio = opts.aspectRatio;
    if (opts.references && opts.references.length > 0) {
      if (opts.modelId.includes("flux-kontext")) {
        payload.image = opts.references[0];
      } else {
        payload.images = opts.references;
      }
    }
    console.log(
      `[WaveSpeed] generateImage ${opts.modelId}: ${JSON.stringify(payload).slice(0, 240)}`
    );
    return this.route(opts.modelId, payload);
  }

  /**
   * Studio operation: text-to-speech (ElevenLabs v4 / MiniMax Speech).
   */
  async speak(opts: {
    modelId: string;
    text: string;
    voiceId: string;
    stability?: number;
    similarity?: number;
  }) {
    const payload: Record<string, unknown> = {
      text: opts.text,
      voice_id: opts.voiceId,
    };
    if (typeof opts.stability === "number") payload.stability = opts.stability;
    if (typeof opts.similarity === "number") payload.similarity = opts.similarity;
    console.log(
      `[WaveSpeed] speak ${opts.modelId}: voice_id=${opts.voiceId}, chars=${opts.text.length}`
    );
    return this.route(opts.modelId, payload);
  }

  /**
   * Trigger WaveSpeed Lyria background music generation.
   */
  async triggerMusic(prompt: string) {
    console.log(`[WaveSpeed] Requesting Lyria music: prompt='${prompt}'`);
    return this.route("google/lyria-3-clip/music", { prompt });
  }

  /**
   * Poll a prediction result URL until the job completes or fails.
   * Returns the output media URLs.
   */
  async pollPrediction(
    resultUrl: string,
    intervalMs = 5000,
    timeoutMs = 600000
  ): Promise<string[]> {
    if (isRenderfulUrl(resultUrl)) {
      return pollRenderful(resultUrl, intervalMs, timeoutMs);
    }
    const startTime = Date.now();
    console.log(`[WaveSpeed] Polling prediction result at ${resultUrl}...`);

    while (Date.now() - startTime < timeoutMs) {
      const body = await this.requestJson(resultUrl);
      const result = body.data || body;
      const status = result.status;

      if (status === "completed") {
        const outputs = result.outputs || [];
        if (!outputs.length) {
          throw new Error(
            `WaveSpeed prediction completed but returned no outputs: ${JSON.stringify(result)}`
          );
        }
        return outputs;
      } else if (status === "failed" || status === "cancelled" || status === "timeout") {
        throw new Error(
          `WaveSpeed prediction failed: ${result.error || "Unknown prediction error"} (status: ${status})`
        );
      } else if (status !== "created" && status !== "processing") {
        throw new Error(`Unexpected WaveSpeed status: ${status}`);
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }

    throw new Error(`WaveSpeed prediction timed out after ${timeoutMs / 1000} seconds.`);
  }
}
