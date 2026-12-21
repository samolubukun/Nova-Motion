import { getVideoModel } from "../../../src/lib/catalog/models";
import { MARKETING_STEPS, getAdFormat } from "../../../src/lib/catalog/studios";
import { directorText } from "../../../src/lib/llm";
import { WavespeedClient } from "../../../src/lib/wavespeed";
import type { MarketingSettings } from "../../../shared/generation-schema";
import type { RunnerContext, RunnerResult } from "../engine";
import { downloadAndStoreOutput } from "../storage";

export async function runMarketingGeneration(
  ctx: RunnerContext,
  clientOverride?: WavespeedClient
): Promise<RunnerResult> {
  const settings = ctx.row.settings as unknown as MarketingSettings;
  const format = getAdFormat(settings.format);
  if (!format) throw new Error(`Unknown ad format: ${settings.format}`);
  const model = getVideoModel("seedance-2.5")!;

  const fallback =
    `${format.direction} The product is exactly the one in the reference images: same shape, colours, label and logo. ${settings.prompt}`.trim();

  ctx.reportStep(MARKETING_STEPS[0] ?? "Writing the ad", 15);
  const adPrompt = await directorText({
    system: `You direct a video model that makes ${settings.duration}-second product ads in ${settings.aspectRatio}. You are given photos of the product, the ad format and an optional brief. ${format.direction} Write one instruction of at most 120 words for the video model. Say what the product is and describe its shape, colours and label so it stays exactly as photographed (refer to the photos as "the reference image(s)"). Then describe the ad beat by beat, with sound, for this format. Do not invent claims, prices or on-screen text. Reply with the instruction only.`,
    user: settings.prompt
      ? `Brief: ${settings.prompt}`
      : "No brief: build the ad from the product and the format.",
    images: settings.products,
    fallback,
  });

  const modelId = model.wavespeed.r2v ?? model.wavespeed.t2v!;
  ctx.reportStep(MARKETING_STEPS[1] ?? "Generating", 35);
  const client = clientOverride ?? new WavespeedClient();
  const sub = await client.generateVideo({
    modelId,
    prompt: adPrompt,
    duration: settings.duration,
    aspectRatio: settings.aspectRatio,
    resolution: settings.resolution,
    audio: true,
    references: settings.products,
  });

  const urls = await client.pollPrediction(sub.resultUrl, 8000, 600000);
  if (!urls[0]) throw new Error("Video provider returned no output.");

  ctx.reportStep(MARKETING_STEPS[2] ?? "Saving", 90);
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
