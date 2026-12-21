import { getSpeechModel } from "../../../src/lib/catalog/models";
import { WavespeedClient } from "../../../src/lib/wavespeed";
import type { AudioSettings } from "../../../shared/generation-schema";
import type { RunnerContext, RunnerResult } from "../engine";
import { downloadAndStoreOutput } from "../storage";

export async function runAudioGeneration(
  ctx: RunnerContext,
  clientOverride?: WavespeedClient
): Promise<RunnerResult> {
  const settings = ctx.row.settings as unknown as AudioSettings;
  const model = getSpeechModel(settings.model);
  if (!model) {
    throw new Error(`Unknown speech model: ${settings.model}`);
  }

  ctx.reportStep("Generating voiceover", 25);

  const client = clientOverride ?? new WavespeedClient();
  const sub = await client.speak({
    modelId: model.wavespeed,
    text: settings.prompt,
    voiceId: settings.voice,
  });

  ctx.reportStep("Waiting for provider", 60);
  const urls = await client.pollPrediction(sub.resultUrl, 3000, 120000);
  const audioUrl = urls[0];
  if (!audioUrl) {
    throw new Error("Speech provider returned no audio output.");
  }

  ctx.reportStep("Saving audio", 85);
  const stored = await downloadAndStoreOutput({
    generationId: ctx.row.id,
    index: 0,
    url: audioUrl,
    defaultContentType: "audio/mpeg",
    defaultExt: "mp3",
  });

  return {
    outputs: [stored],
    model: model.id,
    provider: sub.resultUrl.includes("renderful") ? "renderful" : "wavespeed",
  };
}
