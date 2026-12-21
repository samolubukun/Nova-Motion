import { getImageModel } from "../../../src/lib/catalog/models";
import { WavespeedClient } from "../../../src/lib/wavespeed";
import type { ImageSettings } from "../../../shared/generation-schema";
import type { RunnerContext, RunnerResult } from "../engine";
import { downloadAndStoreOutput } from "../storage";

function aspectToSize(aspectRatio: string): string {
  switch (aspectRatio) {
    case "16:9":
      return "1344*768";
    case "9:16":
      return "768*1344";
    case "4:3":
      return "1152*864";
    case "3:4":
      return "864*1152";
    case "3:2":
      return "1216*832";
    case "2:3":
      return "832*1216";
    case "1:1":
    default:
      return "1024*1024";
  }
}

export async function runImageGeneration(
  ctx: RunnerContext,
  clientOverride?: WavespeedClient
): Promise<RunnerResult> {
  const settings = ctx.row.settings as unknown as ImageSettings;
  const model = getImageModel(settings.model);
  if (!model) {
    throw new Error(`Unknown image model: ${settings.model}`);
  }

  const hasRefs = settings.references.length > 0;
  const modelId = hasRefs && model.wavespeed.edit
    ? model.wavespeed.edit
    : model.wavespeed.t2i ?? model.wavespeed.edit;

  if (!modelId) {
    throw new Error(`Model ${model.name} does not support this image request.`);
  }

  ctx.reportStep("Generating your images", 20);

  const client = clientOverride ?? new WavespeedClient();
  const count = Math.max(1, Math.min(4, settings.count || 1));
  const needsSize = modelId.includes("seedream") || modelId.includes("recraft");

  const submissions = await Promise.all(
    Array.from({ length: count }, () =>
      client.generateImage({
        modelId,
        prompt: settings.prompt,
        aspectRatio: needsSize ? undefined : settings.aspectRatio,
        size: needsSize ? aspectToSize(settings.aspectRatio) : undefined,
        references: hasRefs ? settings.references : undefined,
      })
    )
  );

  ctx.reportStep("Waiting for provider", 55);
  const allUrls: string[] = [];
  for (const sub of submissions) {
    const urls = await client.pollPrediction(sub.resultUrl, 5000, 180000);
    if (urls[0]) allUrls.push(urls[0]);
  }

  if (allUrls.length === 0) {
    throw new Error("Image provider returned no outputs.");
  }

  ctx.reportStep("Saving outputs", 85);
  const outputs = await Promise.all(
    allUrls.map((url, idx) =>
      downloadAndStoreOutput({
        generationId: ctx.row.id,
        index: idx,
        url,
        defaultContentType: "image/png",
        defaultExt: "png",
      })
    )
  );

  return {
    outputs,
    model: model.id,
    provider: submissions[0]?.resultUrl.includes("renderful") ? "renderful" : "wavespeed",
  };
}
