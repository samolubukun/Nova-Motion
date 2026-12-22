import { getVideoModel } from "../../../src/lib/catalog/models";
import {
  CINEMA_APERTURES,
  CINEMA_CAMERAS,
  CINEMA_FOCALS,
  CINEMA_GENRES,
  CINEMA_LENSES,
  CINEMA_LIGHTING,
  CINEMA_MOVEMENTS,
  CINEMA_STEPS,
  findChoice,
} from "../../../src/lib/catalog/studios";
import { directorText } from "../../../src/lib/llm";
import { videoPromptRules } from "../../../src/lib/prompt-craft";
import { WavespeedClient } from "../../../src/lib/wavespeed";
import type { CinemaSettings } from "../../../shared/generation-schema";
import type { RunnerContext, RunnerResult } from "../engine";
import { downloadAndStoreOutput } from "../storage";

function rig(settings: CinemaSettings): string[] {
  return [
    findChoice(CINEMA_GENRES, settings.genre),
    findChoice(CINEMA_CAMERAS, settings.camera),
    findChoice(CINEMA_LENSES, settings.lens),
    findChoice(CINEMA_FOCALS, settings.focal),
    findChoice(CINEMA_APERTURES, settings.aperture),
    findChoice(CINEMA_MOVEMENTS, settings.movement),
    findChoice(CINEMA_LIGHTING, settings.lighting),
  ].flatMap((choice) => (choice?.direction ? [choice.direction] : []));
}

export async function runCinemaGeneration(
  ctx: RunnerContext,
  clientOverride?: WavespeedClient
): Promise<RunnerResult> {
  const settings = ctx.row.settings as unknown as CinemaSettings;
  const model = getVideoModel("seedance-2.5")!;
  const directions = rig(settings);
  const fallback = [settings.prompt, ...directions].join("\n\n");

  ctx.reportStep(CINEMA_STEPS[0] ?? "Writing the shot", 15);
  const shotPrompt = await directorText({
    system: [
      "You are a cinematographer writing the prompt for a text-to-video model. You are given a scene and the rig chosen for it. Write one shot description of at most 130 words that stages the scene with exactly that rig: name the camera format, lens, focal length, aperture, camera movement and lighting that were chosen, and let the genre set pacing and mood. Decide yourself whatever was not chosen, with one camera move at most.",
      "Rules:",
      videoPromptRules({
        modelId: model.id,
        duration: settings.duration,
        audio: settings.audio,
        hasStartFrame: Boolean(settings.startFrame),
      }),
      "Reply with the shot description only.",
    ].join("\n"),
    user: `Scene: ${settings.prompt}\n\nRig:\n${directions.map((line) => `- ${line}`).join("\n")}`,
    fallback,
  });

  const modelId = settings.startFrame ? model.wavespeed.i2v! : model.wavespeed.t2v!;
  ctx.reportStep(CINEMA_STEPS[1] ?? "Generating", 35);
  const client = clientOverride ?? new WavespeedClient();
  const sub = await client.generateVideo({
    modelId,
    prompt: shotPrompt,
    duration: settings.duration,
    aspectRatio: settings.startFrame ? undefined : settings.aspectRatio,
    resolution: settings.resolution,
    audio: settings.audio,
    image: settings.startFrame,
  });

  const urls = await client.pollPrediction(sub.resultUrl, 8000, 600000);
  if (!urls[0]) throw new Error("Video provider returned no output.");

  ctx.reportStep(CINEMA_STEPS[2] ?? "Saving", 90);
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
