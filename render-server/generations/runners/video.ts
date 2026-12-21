import { getVideoModel } from "../../../src/lib/catalog/models";
import { getPreset } from "../../../src/lib/catalog/presets";
import { directorText } from "../../../src/lib/llm";
import { WavespeedClient } from "../../../src/lib/wavespeed";
import type { VideoSettings } from "../../../shared/generation-schema";
import type { RunnerContext, RunnerResult } from "../engine";
import { downloadAndStoreOutput } from "../storage";

export async function runVideoGeneration(
  ctx: RunnerContext,
  clientOverride?: WavespeedClient
): Promise<RunnerResult> {
  const settings = ctx.row.settings as unknown as VideoSettings;
  const model = getVideoModel(settings.model);
  if (!model) throw new Error(`Unknown video model: ${settings.model}`);

  let text = settings.prompt;
  if (settings.enhance) {
    ctx.reportStep("Enhancing your prompt", 10);
    text = await directorText({
      system:
        "You write prompts for a text-to-video model. Rewrite the user's idea as one vivid paragraph of at most 90 words: subject, action, setting, light, lens and mood. Keep every detail the user gave. Do not add camera movement. Reply with the prompt only.",
      user: text,
      fallback: text,
    });
  }

  const direction = getPreset(settings.preset)?.direction;
  if (direction) {
    text = `${text}\n\n${direction}`;
  }

  const hasStart = Boolean(settings.startFrame);
  const modelId = hasStart
    ? model.wavespeed.i2v ?? model.wavespeed.t2v
    : model.wavespeed.t2v ?? model.wavespeed.i2v;
  if (!modelId) {
    throw new Error(`Model ${model.name} does not support this video mode.`);
  }

  ctx.reportStep("Generating your video", 25);
  const client = clientOverride ?? new WavespeedClient();
  const sub = await client.generateVideo({
    modelId,
    prompt: text,
    duration: settings.duration,
    aspectRatio: hasStart && modelId.includes("seedance") ? undefined : settings.aspectRatio,
    resolution: settings.resolution,
    audio: model.audio ? settings.audio : undefined,
    image: settings.startFrame,
    endImage: settings.endFrame,
  });

  ctx.reportStep("Waiting for provider", 55);
  const urls = await client.pollPrediction(sub.resultUrl, 8000, 600000);
  if (!urls[0]) throw new Error("Video provider returned no output.");

  ctx.reportStep("Saving", 90);
  const stored = await downloadAndStoreOutput({
    generationId: ctx.row.id,
    index: 0,
    url: urls[0],
    defaultContentType: "video/mp4",
    defaultExt: "mp4",
  });

  return {
    outputs: [stored],
    model: model.id,
    provider: sub.resultUrl.includes("renderful") ? "renderful" : "wavespeed",
  };
}
