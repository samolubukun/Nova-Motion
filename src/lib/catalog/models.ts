export type ModelTier = "budget" | "standard" | "premium";

export interface VideoModelSpec {
  id: string;
  name: string;
  tier: ModelTier;
  wavespeed: {
    t2v?: string;
    i2v?: string;
    r2v?: string;
    edit?: string;
  };
  renderful?: {
    t2v?: string;
    i2v?: string;
    r2v?: string;
    edit?: string;
  };
  fallback?: string;
  durations: number[];
  aspectRatios: string[];
  resolutions: string[];
  frames: "start" | "start-and-end" | "none";
  audio: boolean;
  usdPerSecond: (resolution: string, audio: boolean) => number;
  verifiedOn: "2026-12-18";
}

export interface ImageModelSpec {
  id: string;
  name: string;
  tier: ModelTier;
  wavespeed: {
    t2i?: string;
    edit?: string;
  };
  renderful?: {
    t2i?: string;
    edit?: string;
  };
  fallback?: string;
  aspectRatios: string[];
  maxReferences: number;
  usdPerImage: number | null;
  verifiedOn: "2026-12-18";
}

export interface SpeechModelSpec {
  id: string;
  name: string;
  tier: ModelTier;
  wavespeed: string;
  renderful?: string;
  maxChars: number;
  usdPer1kChars: number | null;
  verifiedOn: "2026-12-18";
}

export interface LipsyncModelSpec {
  id: string;
  name: string;
  tier: ModelTier;
  mode: "i2v" | "talking-avatar" | "v2v";
  wavespeed: string;
  renderful?: string;
  durations: number[];
  aspectRatios: string[];
  resolutions: string[];
  usdPerSecond: (resolution: string) => number | null;
  verifiedOn: "2026-12-18";
}

export interface EditModelSpec {
  id: string;
  name: string;
  tier: ModelTier;
  wavespeed: string;
  renderful?: string;
  resolutions: string[];
  minDuration: number;
  maxDuration: number;
  maxReferences: number;
  baseUsd: number;
  verifiedOn: "2026-12-18";
}

export const VIDEO_MODELS: VideoModelSpec[] = [
  {
    id: "wan-3.0",
    name: "Wan 3.0",
    tier: "budget",
    wavespeed: {
      t2v: "alibaba/wan-3.0/text-to-video",
      i2v: "alibaba/wan-3.0/image-to-video",
      r2v: "alibaba/wan-3.0/reference-to-video",
    },
    renderful: {
      t2v: "wan-3.0-t2v",
      i2v: "wan-3.0-i2v",
      r2v: "wan-3.0-r2v",
    },
    durations: [4, 5, 6, 8, 10, 15],
    aspectRatios: ["16:9", "9:16", "1:1", "4:3", "3:4"],
    resolutions: ["480p", "720p", "1080p"],
    frames: "start",
    audio: true,
    usdPerSecond: (res) => (res === "1080p" ? 0.14 : res === "480p" ? 0.06 : 0.09),
    verifiedOn: "2026-12-18",
  },
  {
    id: "seedance-2.5",
    name: "Seedance 2.5",
    tier: "premium",
    wavespeed: {
      t2v: "bytedance/seedance-2.5/text-to-video",
      i2v: "bytedance/seedance-2.5/image-to-video",
      r2v: "bytedance/seedance-2.5/reference-to-video",
      edit: "bytedance/seedance-2.5/video-edit",
    },
    renderful: {
      // Renderful has no Seedance 2.5 text-to-video; Seedance 2.0 is the closest.
      t2v: "seedance-2.0-t2v",
      i2v: "seedance-2.5-i2v",
      edit: "seedance-2.5-video-edit",
      r2v: "wan-3.0-r2v",
    },
    fallback: "wan-3.0",
    durations: [4, 5, 6, 8, 10, 15, 20, 30],
    aspectRatios: ["16:9", "9:16", "4:3", "3:4", "1:1", "21:9"],
    resolutions: ["480p", "720p", "1080p", "4k"],
    frames: "start-and-end",
    audio: true,
    usdPerSecond: (res) =>
      res === "4k" ? 0.65 : res === "1080p" ? 0.48 : res === "480p" ? 0.162 : 0.324,
    verifiedOn: "2026-12-18",
  },
  {
    id: "veo-3.1-fast",
    name: "Veo 3.1 Fast",
    tier: "standard",
    wavespeed: {
      t2v: "google/veo3.1-fast/text-to-video",
      i2v: "google/veo3.1-fast/image-to-video",
      r2v: "google/veo3.1-fast/reference-to-video",
    },
    renderful: {
      t2v: "google-veo-3.1-fast",
      i2v: "google-veo-3.1-fast-i2v",
    },
    durations: [4, 6, 8],
    aspectRatios: ["16:9", "9:16"],
    resolutions: ["720p", "1080p", "4k"],
    frames: "start-and-end",
    audio: true,
    usdPerSecond: (res) => (res === "4k" ? 0.25 : res === "1080p" ? 0.15 : 0.1),
    verifiedOn: "2026-12-18",
  },
  {
    id: "happywan",
    name: "HappyWan",
    tier: "budget",
    wavespeed: {
      t2v: "alibaba/happywan/text-to-video",
      i2v: "alibaba/happywan/image-to-video",
      edit: "alibaba/happywan/video-edit",
    },
    renderful: {
      t2v: "wan-2.7-t2v",
      i2v: "wan-2.7-i2v",
      edit: "wan-2.7-videoedit",
    },
    durations: [4, 5, 8, 10, 15, 20, 30],
    aspectRatios: ["16:9", "9:16", "1:1", "4:3", "3:4"],
    resolutions: ["480p", "720p", "1080p"],
    frames: "start-and-end",
    audio: false,
    usdPerSecond: (res) => (res === "1080p" ? 0.14 : res === "480p" ? 0.06 : 0.095),
    verifiedOn: "2026-12-18",
  },
  {
    id: "grok-imagine-1.5",
    name: "Grok Imagine 1.5",
    tier: "standard",
    wavespeed: {
      t2v: "x-ai/grok-imagine-video-v1.5/text-to-video",
      i2v: "x-ai/grok-imagine-video-v1.5/image-to-video",
    },
    renderful: {
      i2v: "grok-imagine-video-1.5-i2v",
    },
    durations: [4, 5, 6, 8, 10, 15],
    aspectRatios: ["16:9", "1:1", "9:16", "3:2", "2:3"],
    resolutions: ["480p", "720p", "1080p"],
    frames: "start",
    audio: false,
    usdPerSecond: (res) => (res === "1080p" ? 0.2 : res === "480p" ? 0.09 : 0.14),
    verifiedOn: "2026-12-18",
  },
];

export const EDIT_MODELS: EditModelSpec[] = [
  {
    id: "seedance-2.5-edit",
    name: "Seedance 2.5 Video Edit",
    tier: "premium",
    wavespeed: "bytedance/seedance-2.5/video-edit",
    renderful: "seedance-2.5-video-edit",
    resolutions: ["480p", "720p", "1080p"],
    minDuration: 4,
    maxDuration: 30,
    maxReferences: 4,
    baseUsd: 1.584,
    verifiedOn: "2026-12-18",
  },
  {
    id: "happywan-edit",
    name: "HappyWan Video Edit",
    tier: "budget",
    wavespeed: "alibaba/happywan/video-edit",
    renderful: "wan-2.7-videoedit",
    resolutions: ["480p", "720p", "1080p"],
    minDuration: 4,
    maxDuration: 30,
    maxReferences: 4,
    baseUsd: 0.38,
    verifiedOn: "2026-12-18",
  },
];

export const IMAGE_MODELS: ImageModelSpec[] = [
  {
    id: "seedream-4.5",
    name: "Seedream 4.5",
    tier: "standard",
    wavespeed: {
      t2i: "bytedance/seedream-v4.5",
      edit: "bytedance/seedream-v4.5/edit",
    },
    renderful: {
      t2i: "seedream-4.5",
    },
    aspectRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3"],
    maxReferences: 4,
    usdPerImage: null,
    verifiedOn: "2026-12-18",
  },
  {
    id: "flux-kontext-pro",
    name: "FLUX Kontext Pro",
    tier: "standard",
    wavespeed: {
      edit: "wavespeed-ai/flux-kontext-pro",
    },
    renderful: {
      t2i: "flux-kontext-pro",
      edit: "flux-kontext-pro-i2i",
    },
    aspectRatios: ["1:1", "16:9", "9:16", "4:3", "3:4"],
    maxReferences: 1,
    usdPerImage: null,
    verifiedOn: "2026-12-18",
  },
  {
    id: "recraft-v4",
    name: "Recraft V4",
    tier: "standard",
    wavespeed: {
      t2i: "recraft-ai/recraft-v4/text-to-image",
    },
    aspectRatios: ["1:1", "16:9", "9:16", "4:3", "3:4"],
    maxReferences: 0,
    usdPerImage: 0.05,
    verifiedOn: "2026-12-18",
  },
  {
    id: "grok-imagine-image",
    name: "Grok Imagine Image",
    tier: "budget",
    wavespeed: {
      t2i: "x-ai/grok-imagine-image/text-to-image",
      edit: "x-ai/grok-imagine-image/edit",
    },
    renderful: {
      t2i: "grok-imagine-image",
    },
    aspectRatios: ["1:1", "16:9", "9:16", "4:3", "3:4", "2:1", "20:9"],
    maxReferences: 2,
    usdPerImage: 0.022,
    verifiedOn: "2026-12-18",
  },
  {
    id: "gpt-image-2",
    name: "GPT Image 2",
    tier: "premium",
    wavespeed: {
      t2i: "openai/gpt-image-2/text-to-image",
    },
    renderful: {
      t2i: "gpt-image-2",
    },
    aspectRatios: ["1:1", "16:9", "9:16", "4:3", "3:4"],
    maxReferences: 0,
    usdPerImage: null,
    verifiedOn: "2026-12-18",
  },
  {
    id: "nano-banana-2",
    name: "Nano Banana 2",
    tier: "standard",
    wavespeed: {
      t2i: "google/nano-banana-2/text-to-image",
      edit: "google/nano-banana-2/edit",
    },
    renderful: {
      t2i: "nano-banana-2",
    },
    aspectRatios: ["1:1", "16:9", "9:16", "4:3", "3:4"],
    maxReferences: 4,
    usdPerImage: null,
    verifiedOn: "2026-12-18",
  },
];

export const SPEECH_MODELS: SpeechModelSpec[] = [
  {
    id: "eleven-v4",
    name: "ElevenLabs v4",
    tier: "standard",
    wavespeed: "elevenlabs/eleven-v4",
    renderful: "eleven_v3",
    maxChars: 3000,
    usdPer1kChars: 0.08,
    verifiedOn: "2026-12-18",
  },
  {
    id: "eleven-v3",
    name: "ElevenLabs v3",
    tier: "standard",
    wavespeed: "elevenlabs/eleven-v3",
    renderful: "eleven_v3",
    maxChars: 3000,
    usdPer1kChars: null,
    verifiedOn: "2026-12-18",
  },
  {
    id: "minimax-speech-2.6-hd",
    name: "MiniMax Speech 2.6 HD",
    tier: "standard",
    wavespeed: "minimax/speech-2.6-hd",
    renderful: "speech-2.6-hd",
    maxChars: 3000,
    usdPer1kChars: 0.1,
    verifiedOn: "2026-12-18",
  },
];

export const LIPSYNC_MODELS: LipsyncModelSpec[] = [
  {
    id: "seedance-2.5-lipsync",
    name: "Seedance 2.5 (Native Audio)",
    tier: "premium",
    mode: "i2v",
    wavespeed: "bytedance/seedance-2.5/image-to-video",
    renderful: "seedance-2.5-i2v",
    durations: [4, 5, 6, 8, 10, 15],
    aspectRatios: ["9:16", "16:9", "1:1"],
    resolutions: ["480p", "720p"],
    usdPerSecond: (res) => (res === "480p" ? 0.162 : 0.324),
    verifiedOn: "2026-12-18",
  },
  {
    id: "veo-3.1-fast-lipsync",
    name: "Veo 3.1 Fast (Native Audio)",
    tier: "standard",
    mode: "i2v",
    wavespeed: "google/veo3.1-fast/image-to-video",
    renderful: "google-veo-3.1-fast-i2v",
    durations: [4, 6, 8],
    aspectRatios: ["9:16", "16:9"],
    resolutions: ["720p", "1080p"],
    usdPerSecond: (res) => (res === "1080p" ? 0.15 : 0.1),
    verifiedOn: "2026-12-18",
  },
  {
    id: "seedance-2.5-talking-avatar",
    name: "Seedance 2.5 Talking Avatar",
    tier: "premium",
    mode: "talking-avatar",
    wavespeed: "bytedance/seedance-2.5/talking-avatar",
    // WaveSpeed-only: Renderful's kling-lipsync takes a video, not image + audio.
    durations: [4, 5, 6, 8, 10, 15],
    aspectRatios: ["9:16", "16:9", "1:1"],
    resolutions: ["480p", "720p"],
    usdPerSecond: (res) => (res === "480p" ? 0.2 : 0.396),
    verifiedOn: "2026-12-18",
  },
  {
    id: "sync-lipsync-2",
    name: "Sync Lipsync 2 (Video)",
    tier: "standard",
    mode: "v2v",
    wavespeed: "sync/lipsync-2",
    renderful: "kling-lipsync",
    durations: [4, 5, 8, 10, 15],
    aspectRatios: ["9:16", "16:9", "1:1"],
    resolutions: ["720p"],
    usdPerSecond: () => null,
    verifiedOn: "2026-12-18",
  },
];

export const DIRECTOR_MODEL = {
  id: "gemini-2.5-flash",
  wavespeed: "google/gemini-2.5-flash",
  renderful: "gemini-2.5-flash",
  verifiedOn: "2026-12-18" as const,
};

export function getVideoModel(id: string): VideoModelSpec | undefined {
  return VIDEO_MODELS.find((m) => m.id === id);
}

export function getEditModel(id: string): EditModelSpec | undefined {
  return EDIT_MODELS.find((m) => m.id === id);
}

export function getImageModel(id: string): ImageModelSpec | undefined {
  return IMAGE_MODELS.find((m) => m.id === id);
}

export function getSpeechModel(id: string): SpeechModelSpec | undefined {
  return SPEECH_MODELS.find((m) => m.id === id);
}

export interface VoiceSpec {
  id: string;
  name: string;
  gender: "Female" | "Male";
  tone: string;
  color: string;
}

export const VOICES: readonly VoiceSpec[] = [
  { id: "21m00Tcm4TlvDq8ikWAM", name: "Rachel", gender: "Female", tone: "Calm narrator", color: "#4da3ff" },
  { id: "EXAVITQu4vr4xnSDxMaL", name: "Bella", gender: "Female", tone: "Soft and warm", color: "#ff7ab6" },
  { id: "MF3mGyEYCl7XYWbV6V6O", name: "Elli", gender: "Female", tone: "Bright and young", color: "#5ec8ff" },
  { id: "AZnzlk1XvdvUeBnXmlld", name: "Domi", gender: "Female", tone: "Confident", color: "#ffb347" },
  { id: "pNInz6obpgDQGcFmaJgB", name: "Adam", gender: "Male", tone: "Deep narrator", color: "#9d8cff" },
  { id: "ErXwobaYiN019PkySvjV", name: "Antoni", gender: "Male", tone: "Friendly", color: "#4be3a4" },
  { id: "TxGEqnHWrfWFTfGW9XjX", name: "Josh", gender: "Male", tone: "Energetic", color: "#ff6b5e" },
  { id: "VR6AewLTigWG4xSOukaG", name: "Arnold", gender: "Male", tone: "Gravelly", color: "#c9cbd0" },
];

export function getVoice(id: string): VoiceSpec | undefined {
  return VOICES.find((v) => v.id === id);
}

export function getLipsyncModel(id: string): LipsyncModelSpec | undefined {
  return LIPSYNC_MODELS.find((m) => m.id === id);
}
