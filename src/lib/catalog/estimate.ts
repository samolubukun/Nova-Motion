import {
  getEditModel,
  getImageModel,
  getLipsyncModel,
  getSpeechModel,
  getVideoModel,
} from "./models";

export function estimateUsd(input: {
  kind: string;
  model?: string;
  duration?: number;
  resolution?: string;
  audio?: boolean;
  count?: number;
  prompt?: string;
}): number | null {
  switch (input.kind) {
    case "video": {
      const m = input.model ? getVideoModel(input.model) : undefined;
      if (!m || !input.duration) return null;
      return input.duration * m.usdPerSecond(input.resolution || "720p", Boolean(input.audio));
    }
    case "cinema":
    case "marketing": {
      const m = getVideoModel("seedance-2.5");
      if (!m || !input.duration) return null;
      return input.duration * m.usdPerSecond(input.resolution || "480p", true);
    }
    case "video-edit": {
      const m = input.model ? getEditModel(input.model) : undefined;
      return m ? m.baseUsd : null;
    }
    case "image": {
      const m = input.model ? getImageModel(input.model) : undefined;
      if (!m || m.usdPerImage === null) return null;
      return m.usdPerImage * Math.max(1, input.count || 1);
    }
    case "audio": {
      const m = input.model ? getSpeechModel(input.model) : undefined;
      if (!m || m.usdPer1kChars === null || !input.prompt) return null;
      return (input.prompt.length / 1000) * m.usdPer1kChars;
    }
    case "lipsync": {
      const m = input.model ? getLipsyncModel(input.model) : undefined;
      if (!m || !input.duration) return null;
      const rate = m.usdPerSecond(input.resolution || "480p");
      return rate === null ? null : input.duration * rate;
    }
    default:
      return null;
  }
}

export function formatUsd(usd: number | null | undefined): string | null {
  if (usd === null || usd === undefined || !Number.isFinite(usd) || usd <= 0) {
    return null;
  }
  return `≈ $${usd.toFixed(usd < 0.1 ? 3 : 2)}`;
}
