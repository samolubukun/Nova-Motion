import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SqliteGenerationsRepo } from "../render-server/generations/repo";
import type { RunnerContext } from "../render-server/generations/engine";
import { runImageGeneration } from "../render-server/generations/runners/image";
import { runAudioGeneration } from "../render-server/generations/runners/audio";
import { runVideoGeneration } from "../render-server/generations/runners/video";
import { runCinemaGeneration } from "../render-server/generations/runners/cinema";
import { runMarketingGeneration } from "../render-server/generations/runners/marketing";
import { runLipsyncGeneration } from "../render-server/generations/runners/lipsync";
import { runVideoEditGeneration } from "../render-server/generations/runners/edit";
import type { WavespeedClient } from "../src/lib/wavespeed";

function makeFakeClient(calls: Array<{ op: string; payload: unknown }>): WavespeedClient {
  return {
    generateImage: async (payload: unknown) => {
      calls.push({ op: "generateImage", payload });
      return { predictionId: "p1", resultUrl: "https://api.wavespeed.ai/api/v3/predictions/p1/result" };
    },
    speak: async (payload: unknown) => {
      calls.push({ op: "speak", payload });
      return { predictionId: "p2", resultUrl: "https://api.wavespeed.ai/api/v3/predictions/p2/result" };
    },
    generateVideo: async (payload: unknown) => {
      calls.push({ op: "generateVideo", payload });
      return { predictionId: "p3", resultUrl: "https://api.wavespeed.ai/api/v3/predictions/p3/result" };
    },
    editVideo: async (payload: unknown) => {
      calls.push({ op: "editVideo", payload });
      return { predictionId: "p4", resultUrl: "https://api.wavespeed.ai/api/v3/predictions/p4/result" };
    },
    triggerModel: async (modelId: string, payload: unknown) => {
      calls.push({ op: `triggerModel:${modelId}`, payload });
      return { predictionId: "p5", resultUrl: "https://api.wavespeed.ai/api/v3/predictions/p5/result" };
    },
    pollPrediction: async (resultUrl: string) => {
      if (resultUrl.includes("p1")) return ["https://cdn.mock/out.png"];
      if (resultUrl.includes("p2")) return ["https://cdn.mock/out.mp3"];
      return ["https://cdn.mock/out.mp4"];
    },
  } as unknown as WavespeedClient;
}

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "nm-runners-"));
  const repo = new SqliteGenerationsRepo(path.join(tmpDir, "test.db"));
  const prevFetch = globalThis.fetch;

  // Mock output downloads cleanly
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input.toString();
    if (url.endsWith(".png")) {
      return new Response(new Uint8Array([137, 80, 78, 71]), {
        status: 200,
        headers: { "content-type": "image/png" },
      });
    }
    if (url.endsWith(".mp3")) {
      return new Response(new Uint8Array([73, 68, 51]), {
        status: 200,
        headers: { "content-type": "audio/mpeg" },
      });
    }
    if (url.endsWith(".mp4")) {
      return new Response(new Uint8Array([0, 0, 0, 24]), {
        status: 200,
        headers: { "content-type": "video/mp4" },
      });
    }
    throw new Error(`Unexpected fetch in runner mock test: ${url}`);
  }) as typeof fetch;

  const makeCtx = (kind: RunnerContext["row"]["kind"], settings: Record<string, unknown>): RunnerContext => {
    const row = repo.create({ kind, settings });
    return {
      row,
      repo,
      signal: new AbortController().signal,
      reportStep: (step, progress) => {
        repo.update(row.id, { step, ...(progress !== undefined ? { progress } : {}) });
      },
    };
  };

  try {
    // 1. Image runner (count = 2)
    const imgCalls: Array<{ op: string; payload: unknown }> = [];
    const imgRes = await runImageGeneration(
      makeCtx("image", {
        kind: "image",
        prompt: "A blue glass sphere",
        model: "seedream-4.5",
        aspectRatio: "1:1",
        count: 2,
        references: [],
      }),
      makeFakeClient(imgCalls)
    );
    assert.equal(imgRes.outputs.length, 2);
    assert.equal(imgCalls.length, 2);

    // 2. Audio runner
    const audioCalls: Array<{ op: string; payload: unknown }> = [];
    const audioRes = await runAudioGeneration(
      makeCtx("audio", {
        kind: "audio",
        prompt: "Hello world",
        model: "eleven-v4",
        voice: "21m00Tcm4TlvDq8ikWAM",
      }),
      makeFakeClient(audioCalls)
    );
    assert.equal(audioRes.outputs.length, 1);
    assert.equal(audioCalls[0].op, "speak");

    // 3. Video runner (first + last frame)
    const vidCalls: Array<{ op: string; payload: unknown }> = [];
    const vidRes = await runVideoGeneration(
      makeCtx("video", {
        kind: "video",
        prompt: "Ocean waves",
        model: "seedance-2.5",
        preset: "dolly-zoom",
        duration: 5,
        aspectRatio: "16:9",
        resolution: "480p",
        audio: true,
        enhance: false,
        startFrame: "https://cdn.mock/s.png",
        endFrame: "https://cdn.mock/e.png",
      }),
      makeFakeClient(vidCalls)
    );
    assert.equal(vidRes.outputs.length, 1);
    assert.equal((vidCalls[0].payload as Record<string, unknown>).endImage, "https://cdn.mock/e.png");

    // 4. Cinema runner (director fail-soft -> fallback)
    const cinCalls: Array<{ op: string; payload: unknown }> = [];
    const cinRes = await runCinemaGeneration(
      makeCtx("cinema", {
        kind: "cinema",
        prompt: "Rainy neon alley",
        genre: "noir",
        camera: "35mm",
        lens: "auto",
        focal: "auto",
        aperture: "auto",
        movement: "auto",
        lighting: "auto",
        duration: 5,
        aspectRatio: "16:9",
        resolution: "480p",
        audio: true,
      }),
      makeFakeClient(cinCalls)
    );
    assert.equal(cinRes.outputs.length, 1);
    const cinPrompt = String((cinCalls[0].payload as Record<string, unknown>).prompt);
    assert.ok(cinPrompt.includes("Rainy neon alley"));

    // 5. Marketing runner
    const mktCalls: Array<{ op: string; payload: unknown }> = [];
    const mktRes = await runMarketingGeneration(
      makeCtx("marketing", {
        kind: "marketing",
        prompt: "Slow spin on marble",
        format: "ugc",
        products: ["https://cdn.mock/prod.png"],
        duration: 5,
        aspectRatio: "9:16",
        resolution: "480p",
      }),
      makeFakeClient(mktCalls)
    );
    assert.equal(mktRes.outputs.length, 1);
    assert.deepEqual((mktCalls[0].payload as Record<string, unknown>).references, ["https://cdn.mock/prod.png"]);

    // 6. Lipsync Mode A & Mode B (TTS -> talking-avatar)
    const lipACalls: Array<{ op: string; payload: unknown }> = [];
    await runLipsyncGeneration(
      makeCtx("lipsync", {
        kind: "lipsync",
        prompt: "Hi there!",
        portrait: "https://cdn.mock/face.png",
        model: "seedance-2.5-lipsync",
        voice: "warm",
        delivery: "natural",
        duration: 5,
        aspectRatio: "9:16",
        resolution: "480p",
        useTts: false,
      }),
      makeFakeClient(lipACalls)
    );
    assert.equal(lipACalls[0].op, "generateVideo");

    const lipBCalls: Array<{ op: string; payload: unknown }> = [];
    await runLipsyncGeneration(
      makeCtx("lipsync", {
        kind: "lipsync",
        prompt: "Hi there!",
        portrait: "https://cdn.mock/face.png",
        model: "seedance-2.5-talking-avatar",
        voice: "21m00Tcm4TlvDq8ikWAM",
        delivery: "natural",
        duration: 5,
        aspectRatio: "9:16",
        resolution: "480p",
        useTts: true,
      }),
      makeFakeClient(lipBCalls)
    );
    assert.equal(lipBCalls[0].op, "speak");
    assert.equal(lipBCalls[1].op, "triggerModel:bytedance/seedance-2.5/talking-avatar");

    // 7. Edit video runner
    const editCalls: Array<{ op: string; payload: unknown }> = [];
    const editRes = await runVideoEditGeneration(
      makeCtx("video-edit", {
        kind: "video-edit",
        mode: "object-swap",
        model: "seedance-2.5-edit",
        prompt: "Swap the mug for a glass",
        clip: "https://cdn.mock/clip.mp4",
        clipDuration: 6,
        references: ["https://cdn.mock/glass.png"],
        resolution: "720p",
      }),
      makeFakeClient(editCalls)
    );
    assert.equal(editRes.outputs.length, 1);
    assert.equal(editCalls[0].op, "editVideo");

    console.log("ok (all 7 studio runners verified)");
  } finally {
    globalThis.fetch = prevFetch;
    repo.close();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // Ignore Windows WAL cleanup lag
    }
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
