import {
  EDIT_MODELS,
  IMAGE_MODELS,
  LIPSYNC_MODELS,
  SPEECH_MODELS,
  VIDEO_MODELS,
} from "./models";

/** Renderful generation types used by the studio models. */
export type StudioRenderfulType =
  | "text-to-image"
  | "image-to-image"
  | "text-to-video"
  | "image-to-video"
  | "reference-to-video"
  | "video-to-video"
  | "text-to-audio";

export interface StudioRenderfulTarget {
  type: StudioRenderfulType;
  model: string;
}

let cache: Record<string, StudioRenderfulTarget> | null = null;

/**
 * WaveSpeed model id -> Renderful target for every studio model that declares a
 * `renderful` id in the catalog (src/lib/catalog/models.ts). Built once from the
 * catalog so the facade and the catalog can never disagree.
 */
export function studioRenderfulMap(): Record<string, StudioRenderfulTarget> {
  if (cache) return cache;
  const map: Record<string, StudioRenderfulTarget> = {};
  const add = (ws: string | undefined, rf: string | undefined, type: StudioRenderfulType) => {
    if (ws && rf) map[ws] = { type, model: rf };
  };

  for (const m of VIDEO_MODELS) {
    add(m.wavespeed.t2v, m.renderful?.t2v, "text-to-video");
    add(m.wavespeed.i2v, m.renderful?.i2v, "image-to-video");
    add(m.wavespeed.r2v, m.renderful?.r2v, "reference-to-video");
    add(m.wavespeed.edit, m.renderful?.edit, "video-to-video");
  }
  for (const m of IMAGE_MODELS) {
    add(m.wavespeed.t2i, m.renderful?.t2i, "text-to-image");
    add(m.wavespeed.edit, m.renderful?.edit, "image-to-image");
  }
  for (const m of SPEECH_MODELS) add(m.wavespeed, m.renderful, "text-to-audio");
  for (const m of EDIT_MODELS) add(m.wavespeed, m.renderful, "video-to-video");
  for (const m of LIPSYNC_MODELS) {
    // Only video-in lipsync has a Renderful equivalent; i2v lipsync reuses the
    // video model's own i2v mapping and talking-avatar is WaveSpeed-only.
    if (m.mode === "v2v") add(m.wavespeed, m.renderful, "video-to-video");
  }
  cache = map;
  return map;
}
