import { z } from "zod";
import {
  getEditModel,
  getImageModel,
  getLipsyncModel,
  getSpeechModel,
  getVideoModel,
  getVoice,
} from "../src/lib/catalog/models";
import { getPreset } from "../src/lib/catalog/presets";
import {
  CINEMA_APERTURES,
  CINEMA_CAMERAS,
  CINEMA_FOCALS,
  CINEMA_GENRES,
  CINEMA_LENSES,
  CINEMA_LIGHTING,
  CINEMA_MOVEMENTS,
  LIPSYNC_DELIVERIES,
  LIPSYNC_VOICES,
  MARKETING_ASPECT_RATIOS,
  MARKETING_MAX_PRODUCTS,
  findChoice,
  getAdFormat,
  lipsyncMaxChars,
} from "../src/lib/catalog/studios";

export const GENERATION_KINDS = [
  "video",
  "video-edit",
  "image",
  "audio",
  "cinema",
  "lipsync",
  "marketing",
] as const;

export const IMAGE_MAX_COUNT = 4;
export const SPEECH_MAX_CHARS = 3000;
export const EDIT_CLIP_SECONDS = { min: 4, max: 30 } as const;
export const EDIT_MAX_REFERENCES = 4;
export const MARKETING_DURATIONS = [5, 10, 15] as const;

function isSafeMediaRef(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.includes("..")) return false;
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  }
  return trimmed.startsWith("uploads/") || trimmed.startsWith("/uploads/");
}

const MediaRefSchema = z
  .string()
  .min(1)
  .refine(isSafeMediaRef, "Media reference must be a valid http(s) URL or uploads/ key without '..'");

const VideoSettingsSchema = z
  .object({
    kind: z.literal("video"),
    prompt: z.string().trim().min(1).max(4000),
    model: z.string().min(1),
    preset: z.string().min(1).default("general"),
    duration: z.number().int().positive(),
    aspectRatio: z.string().min(1),
    resolution: z.string().min(1),
    audio: z.boolean().default(true),
    enhance: z.boolean().default(false),
    startFrame: MediaRefSchema.optional(),
    endFrame: MediaRefSchema.optional(),
  })
  .superRefine((data, ctx) => {
    const model = getVideoModel(data.model);
    if (!model) {
      ctx.addIssue({ code: "custom", path: ["model"], message: `Unknown video model: ${data.model}` });
      return;
    }
    if (!getPreset(data.preset)) {
      ctx.addIssue({ code: "custom", path: ["preset"], message: `Unknown preset: ${data.preset}` });
    }
    if (!model.durations.includes(data.duration)) {
      ctx.addIssue({
        code: "custom",
        path: ["duration"],
        message: `Duration ${data.duration}s is not supported by ${model.name}`,
      });
    }
    if (!model.aspectRatios.includes(data.aspectRatio)) {
      ctx.addIssue({
        code: "custom",
        path: ["aspectRatio"],
        message: `Aspect ratio ${data.aspectRatio} is not supported by ${model.name}`,
      });
    }
    if (!model.resolutions.includes(data.resolution)) {
      ctx.addIssue({
        code: "custom",
        path: ["resolution"],
        message: `Resolution ${data.resolution} is not supported by ${model.name}`,
      });
    }
    if (data.endFrame && !data.startFrame) {
      ctx.addIssue({
        code: "custom",
        path: ["endFrame"],
        message: "endFrame requires startFrame to be set",
      });
    }
    if (data.endFrame && model.frames !== "start-and-end") {
      ctx.addIssue({
        code: "custom",
        path: ["endFrame"],
        message: `${model.name} does not support end frames`,
      });
    }
  });

const VideoEditSettingsSchema = z
  .object({
    kind: z.literal("video-edit"),
    mode: z.enum(["motion-transfer", "object-swap"]),
    model: z.string().min(1).default("seedance-2.5-edit"),
    prompt: z.string().trim().max(4000).default(""),
    clip: MediaRefSchema,
    clipDuration: z.number().min(EDIT_CLIP_SECONDS.min).max(EDIT_CLIP_SECONDS.max),
    references: z.array(MediaRefSchema).max(EDIT_MAX_REFERENCES).default([]),
    resolution: z.string().min(1).default("720p"),
  })
  .superRefine((data, ctx) => {
    const model = getEditModel(data.model);
    if (!model) {
      ctx.addIssue({ code: "custom", path: ["model"], message: `Unknown edit model: ${data.model}` });
      return;
    }
    if (!model.resolutions.includes(data.resolution)) {
      ctx.addIssue({
        code: "custom",
        path: ["resolution"],
        message: `Resolution ${data.resolution} is not supported by ${model.name}`,
      });
    }
    if (!data.prompt && data.references.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["prompt"],
        message: "Provide a prompt or at least one reference image",
      });
    }
  });

const ImageSettingsSchema = z
  .object({
    kind: z.literal("image"),
    prompt: z.string().trim().min(1).max(4000),
    model: z.string().min(1),
    aspectRatio: z.string().min(1),
    count: z.number().int().min(1).max(IMAGE_MAX_COUNT).default(1),
    references: z.array(MediaRefSchema).default([]),
  })
  .superRefine((data, ctx) => {
    const model = getImageModel(data.model);
    if (!model) {
      ctx.addIssue({ code: "custom", path: ["model"], message: `Unknown image model: ${data.model}` });
      return;
    }
    if (!model.aspectRatios.includes(data.aspectRatio)) {
      ctx.addIssue({
        code: "custom",
        path: ["aspectRatio"],
        message: `Aspect ratio ${data.aspectRatio} is not supported by ${model.name}`,
      });
    }
    if (data.references.length > model.maxReferences) {
      ctx.addIssue({
        code: "custom",
        path: ["references"],
        message: `${model.name} supports at most ${model.maxReferences} reference image(s)`,
      });
    }
  });

const AudioSettingsSchema = z
  .object({
    kind: z.literal("audio"),
    prompt: z.string().trim().min(1).max(SPEECH_MAX_CHARS),
    model: z.string().min(1),
    voice: z.string().min(1),
  })
  .superRefine((data, ctx) => {
    if (!getSpeechModel(data.model)) {
      ctx.addIssue({ code: "custom", path: ["model"], message: `Unknown speech model: ${data.model}` });
    }
    if (!getVoice(data.voice)) {
      ctx.addIssue({ code: "custom", path: ["voice"], message: `Unknown voice: ${data.voice}` });
    }
  });

const CinemaSettingsSchema = z
  .object({
    kind: z.literal("cinema"),
    prompt: z.string().trim().min(1).max(4000),
    genre: z.string().min(1),
    camera: z.string().min(1),
    lens: z.string().min(1),
    focal: z.string().min(1),
    aperture: z.string().min(1),
    movement: z.string().min(1),
    lighting: z.string().min(1),
    duration: z.number().int().positive(),
    aspectRatio: z.string().min(1),
    resolution: z.string().min(1),
    audio: z.boolean().default(true),
    startFrame: MediaRefSchema.optional(),
  })
  .superRefine((data, ctx) => {
    const cinemaModel = getVideoModel("seedance-2.5")!;
    if (!findChoice(CINEMA_GENRES, data.genre)) {
      ctx.addIssue({ code: "custom", path: ["genre"], message: "Unknown genre" });
    }
    if (!findChoice(CINEMA_CAMERAS, data.camera)) {
      ctx.addIssue({ code: "custom", path: ["camera"], message: "Unknown camera" });
    }
    if (!findChoice(CINEMA_LENSES, data.lens)) {
      ctx.addIssue({ code: "custom", path: ["lens"], message: "Unknown lens" });
    }
    if (!findChoice(CINEMA_FOCALS, data.focal)) {
      ctx.addIssue({ code: "custom", path: ["focal"], message: "Unknown focal length" });
    }
    if (!findChoice(CINEMA_APERTURES, data.aperture)) {
      ctx.addIssue({ code: "custom", path: ["aperture"], message: "Unknown aperture" });
    }
    if (!findChoice(CINEMA_MOVEMENTS, data.movement)) {
      ctx.addIssue({ code: "custom", path: ["movement"], message: "Unknown camera movement" });
    }
    if (!findChoice(CINEMA_LIGHTING, data.lighting)) {
      ctx.addIssue({ code: "custom", path: ["lighting"], message: "Unknown lighting" });
    }
    if (!cinemaModel.durations.includes(data.duration)) {
      ctx.addIssue({ code: "custom", path: ["duration"], message: "Unsupported duration" });
    }
    if (!cinemaModel.aspectRatios.includes(data.aspectRatio)) {
      ctx.addIssue({ code: "custom", path: ["aspectRatio"], message: "Unsupported aspect ratio" });
    }
    if (!cinemaModel.resolutions.includes(data.resolution)) {
      ctx.addIssue({ code: "custom", path: ["resolution"], message: "Unsupported resolution" });
    }
  });

const LipsyncSettingsSchema = z
  .object({
    kind: z.literal("lipsync"),
    prompt: z.string().trim().min(1).max(4000),
    portrait: MediaRefSchema,
    model: z.string().min(1),
    voice: z.string().min(1),
    delivery: z.string().min(1),
    duration: z.number().int().positive(),
    aspectRatio: z.string().min(1),
    resolution: z.string().min(1),
    useTts: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    const model = getLipsyncModel(data.model);
    if (!model) {
      ctx.addIssue({ code: "custom", path: ["model"], message: `Unknown lipsync model: ${data.model}` });
      return;
    }
    if (!findChoice(LIPSYNC_VOICES, data.voice) && !getVoice(data.voice)) {
      ctx.addIssue({ code: "custom", path: ["voice"], message: `Unknown voice: ${data.voice}` });
    }
    if (!findChoice(LIPSYNC_DELIVERIES, data.delivery)) {
      ctx.addIssue({ code: "custom", path: ["delivery"], message: `Unknown delivery: ${data.delivery}` });
    }
    if (!model.durations.includes(data.duration)) {
      ctx.addIssue({ code: "custom", path: ["duration"], message: "Unsupported duration" });
    }
    if (!model.aspectRatios.includes(data.aspectRatio)) {
      ctx.addIssue({ code: "custom", path: ["aspectRatio"], message: "Unsupported aspect ratio" });
    }
    if (!model.resolutions.includes(data.resolution)) {
      ctx.addIssue({ code: "custom", path: ["resolution"], message: "Unsupported resolution" });
    }
    const maxChars = lipsyncMaxChars(data.duration);
    if (data.prompt.length > maxChars) {
      ctx.addIssue({
        code: "custom",
        path: ["prompt"],
        message: `Line exceeds ${maxChars} characters for a ${data.duration}s clip`,
      });
    }
  });

const MarketingSettingsSchema = z
  .object({
    kind: z.literal("marketing"),
    prompt: z.string().trim().max(2000).default(""),
    format: z.string().min(1),
    products: z.array(MediaRefSchema).min(1).max(MARKETING_MAX_PRODUCTS),
    duration: z.number().int(),
    aspectRatio: z.string().min(1),
    resolution: z.string().min(1).default("480p"),
  })
  .superRefine((data, ctx) => {
    if (!getAdFormat(data.format)) {
      ctx.addIssue({ code: "custom", path: ["format"], message: `Unknown ad format: ${data.format}` });
    }
    if (!(MARKETING_DURATIONS as readonly number[]).includes(data.duration)) {
      ctx.addIssue({ code: "custom", path: ["duration"], message: "Marketing duration must be 5, 10, or 15s" });
    }
    if (!(MARKETING_ASPECT_RATIOS as readonly string[]).includes(data.aspectRatio)) {
      ctx.addIssue({ code: "custom", path: ["aspectRatio"], message: "Unsupported marketing aspect ratio" });
    }
    const model = getVideoModel("seedance-2.5")!;
    if (!model.resolutions.includes(data.resolution)) {
      ctx.addIssue({ code: "custom", path: ["resolution"], message: "Unsupported resolution" });
    }
  });

export const GenerationSettingsSchema = z.discriminatedUnion("kind", [
  VideoSettingsSchema,
  VideoEditSettingsSchema,
  ImageSettingsSchema,
  AudioSettingsSchema,
  CinemaSettingsSchema,
  LipsyncSettingsSchema,
  MarketingSettingsSchema,
]);

export type VideoSettings = z.infer<typeof VideoSettingsSchema>;
export type VideoEditSettings = z.infer<typeof VideoEditSettingsSchema>;
export type ImageSettings = z.infer<typeof ImageSettingsSchema>;
export type AudioSettings = z.infer<typeof AudioSettingsSchema>;
export type CinemaSettings = z.infer<typeof CinemaSettingsSchema>;
export type LipsyncSettings = z.infer<typeof LipsyncSettingsSchema>;
export type MarketingSettings = z.infer<typeof MarketingSettingsSchema>;
export type GenerationSettings = z.infer<typeof GenerationSettingsSchema>;
