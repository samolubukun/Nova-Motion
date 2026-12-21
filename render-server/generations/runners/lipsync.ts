import { getLipsyncModel, getSpeechModel } from "../../../src/lib/catalog/models";
import { LIPSYNC_DELIVERIES, LIPSYNC_VOICES, findChoice } from "../../../src/lib/catalog/studios";
import { WavespeedClient } from "../../../src/lib/wavespeed";
import type { LipsyncSettings } from "../../../shared/generation-schema";
import type { RunnerContext, RunnerResult } from "../engine";
import { downloadAndStoreOutput } from "../storage";

function lipsyncDirection(settings: LipsyncSettings): string {
  const voice = findChoice(LIPSYNC_VOICES, settings.voice);
  const delivery = findChoice(LIPSYNC_DELIVERIES, settings.delivery);
  const line = settings.prompt.replaceAll('"', "'");
  return `The person in the image looks into the camera and says, in ${voice?.direction ?? "a natural voice"}, ${delivery?.direction ?? "calm and clear"}: "${line}" Their lips match every word. Natural blinking, small head movements and a fitting expression. The face, clothing and background stay exactly as in the image. Locked-off camera, one take, no cuts, no captions, no music.`;
}

export async function runLipsyncGeneration(
  ctx: RunnerContext,
  clientOverride?: WavespeedClient
): Promise<RunnerResult> {
  const settings = ctx.row.settings as unknown as LipsyncSettings;
  const model = getLipsyncModel(settings.model);
  if (!model) throw new Error(`Unknown lipsync model: ${settings.model}`);

  const client = clientOverride ?? new WavespeedClient();

  // Mode B: TTS -> talking-avatar when requested or when talking-avatar model is selected.
  if (settings.useTts || model.mode === "talking-avatar") {
    ctx.reportStep("Generating voiceover", 20);
    const speechModel = getSpeechModel("eleven-v4")!;
    const speechSub = await client.speak({
      modelId: speechModel.wavespeed,
      text: settings.prompt,
      voiceId: settings.voice,
    });
    const audioUrls = await client.pollPrediction(speechSub.resultUrl, 3000, 120000);
    if (!audioUrls[0]) throw new Error("TTS provider returned no audio output.");

    ctx.reportStep("Generating talking avatar", 55);
    const avatarModel = getLipsyncModel("seedance-2.5-talking-avatar")!;
    const sub = await client.triggerModel(avatarModel.wavespeed, {
      image: settings.portrait,
      audio: audioUrls[0],
      resolution: settings.resolution,
    });
    const urls = await client.pollPrediction(sub.resultUrl, 8000, 600000);
    if (!urls[0]) throw new Error("Talking avatar provider returned no output.");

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
      model: avatarModel.id,
      provider: sub.resultUrl.includes("renderful") ? "renderful" : "wavespeed",
    };
  }

  // Mode A: Native audio i2v lipsync
  ctx.reportStep("Generating the performance", 30);
  const sub = await client.generateVideo({
    modelId: model.wavespeed,
    prompt: lipsyncDirection(settings),
    duration: settings.duration,
    aspectRatio: model.wavespeed.includes("seedance") ? undefined : settings.aspectRatio,
    resolution: settings.resolution,
    audio: true,
    image: settings.portrait,
  });

  const urls = await client.pollPrediction(sub.resultUrl, 8000, 600000);
  if (!urls[0]) throw new Error("Lipsync provider returned no output.");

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
