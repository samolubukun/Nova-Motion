/** Turns a parsed plan into what the user reviews, with one sample image and voice line. */
import * as fs from "fs";
import * as path from "path";
import { v4 as uuidv4 } from "uuid";
import { generateSpeechWithTimestamps } from "./deepgram";
import { WavespeedClient } from "./wavespeed";
import type { PlanPreview } from "./job-notices";

export async function buildPlanPreview(
  scenes: Array<{ narration: string; visual: string }>,
  assetBaseUrl: string
): Promise<PlanPreview> {
  const preview: PlanPreview = {
    scenes,
    narrationWords: scenes.map((s) => s.narration).join(" ").split(/\s+/).filter(Boolean).length,
  };

  const visual = scenes.find((s) => s.visual)?.visual;
  if (visual) {
    try {
      const client = new WavespeedClient();
      const { resultUrl } = await client.triggerImage(visual, "1024*1024");
      preview.sampleImageUrl = (await client.pollPrediction(resultUrl, 5000, 180000))[0];
    } catch (err) {
      console.warn("[Preview] Sample image failed:", err instanceof Error ? err.message : err);
    }
  }

  const line = scenes.find((s) => s.narration)?.narration;
  if (line) {
    try {
      const dir = path.join(process.cwd(), "public", "assets-temp");
      fs.mkdirSync(dir, { recursive: true });
      const name = `sample-${uuidv4()}.mp3`;
      await generateSpeechWithTimestamps(line, path.join(dir, name));
      preview.sampleAudioUrl = `${assetBaseUrl}/assets-temp/${name}`;
    } catch (err) {
      console.warn("[Preview] Sample voice failed:", err instanceof Error ? err.message : err);
    }
  }
  return preview;
}
