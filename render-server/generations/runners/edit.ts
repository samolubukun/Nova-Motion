import { getEditModel } from "../../../src/lib/catalog/models";
import { directorText } from "../../../src/lib/llm";
import { WavespeedClient } from "../../../src/lib/wavespeed";
import type { VideoEditSettings } from "../../../shared/generation-schema";
import type { RunnerContext, RunnerResult } from "../engine";
import { downloadAndStoreOutput } from "../storage";

const BRIEFS = {
  "motion-transfer":
    "MOTION TRANSFER. The output must keep the reference clip's motion, choreography, camera movement, framing and timing beat for beat, while the cast, the setting and the visual style are rebuilt.",
  "object-swap":
    "OBJECTS SWAP. The output must be the reference clip unchanged, same motion, camera, light and background, except for one element that is replaced.",
};

function fallbackDirection(settings: VideoEditSettings): string {
  const subject =
    settings.references.length > 0 ? "the subject from the reference images" : "";
  return settings.mode === "motion-transfer"
    ? `Recreate the reference video's exact motion, camera movement and timing${subject ? ` with ${subject}` : ""}. ${settings.prompt}`.trim()
    : `Keep the reference video exactly as it is, but replace the main element${subject ? ` with ${subject}` : ""}. ${settings.prompt}`.trim();
}

export async function runVideoEditGeneration(
  ctx: RunnerContext,
  clientOverride?: WavespeedClient
): Promise<RunnerResult> {
  const settings = ctx.row.settings as unknown as VideoEditSettings;
  const model = getEditModel(settings.model);
  if (!model) throw new Error(`Unknown edit model: ${settings.model}`);

  ctx.reportStep("Reading your clip", 15);
  ctx.reportStep("Writing the direction", 30);

  const direction = await directorText({
    system: `You direct a video-to-video model. You are given a reference clip, optional reference images of characters or objects, and the user's request. ${BRIEFS[settings.mode]} Write one instruction of at most 120 words for the video model. Describe the clip's motion and camera concretely, say exactly what is replaced and by what (refer to the images as "the reference image(s)"), and what must stay. Reply with the instruction only.`,
    user: settings.prompt
      ? `Request: ${settings.prompt}`
      : "No written request: use the reference images.",
    images: settings.references.length > 0 ? settings.references : undefined,
    fallback: fallbackDirection(settings),
  });

  ctx.reportStep("Generating the new video", 50);
  const client = clientOverride ?? new WavespeedClient();
  const sub = await client.editVideo({
    modelId: model.wavespeed,
    prompt: direction,
    video: settings.clip,
    references: settings.references.length > 0 ? settings.references : undefined,
    resolution: settings.resolution,
    generateAudio: true,
  });

  const urls = await client.pollPrediction(sub.resultUrl, 8000, 600000);
  if (!urls[0]) throw new Error("Video edit provider returned no output.");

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
