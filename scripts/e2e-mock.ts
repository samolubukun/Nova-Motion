/**
 * Offline end-to-end check of every WaveSpeed/Renderful pipeline — no real
 * API calls. `globalThis.fetch` is replaced by an in-process mock of
 * WaveSpeed (media + LLM), Renderful, Deepgram, OpenAI and a fake CDN, then
 * each pipeline's timeline generator runs against it.
 *
 *   npm run test:e2e
 *
 * Scenarios: WaveSpeed only, Renderful only, both with WaveSpeed failing
 * (Renderful takes over), and OpenAI-key-only LLM.
 */
import * as fs from "fs";
import * as os from "os";
import * as path from "path";

// Work in a scratch cwd so pipelines write public/assets-temp there.
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "nova-e2e-"));
process.chdir(scratch);

// Make polling instantaneous.
const realSetTimeout = globalThis.setTimeout;
(globalThis as { setTimeout: unknown }).setTimeout = ((fn: () => void, ms?: number, ...a: unknown[]) =>
  realSetTimeout(fn, ms && ms > 50 ? 1 : ms, ...a)) as typeof setTimeout;

interface Call { provider: string; model: string; type?: string; body: Record<string, unknown> }
const calls: Call[] = [];
let wavespeedFails = false;
let openaiFails = false;
let nextId = 1;
const jobs = new Map<string, { provider: string; model: string; type?: string }>();

const WHITEBOARD_PLAN = {
  title: "How Rainbows Form",
  tone: "informative",
  music: "light curious marimba",
  scenes: [
    { summary: "Hook", narration: "Ever wondered how rainbows appear after the rain?", description: "A cloud with raindrops drawn in marker", visual_setup: "cloud top left" },
    { summary: "Light", narration: "Sunlight bends as it passes through each tiny raindrop.", description: "A sun and a single raindrop with a light ray", visual_setup: "drop centre" },
    { summary: "Colours", narration: "Each colour bends a little differently, so the light fans out into a spectrum.", description: "A fan of seven coloured arcs", visual_setup: "arc across the page" },
  ],
};

function ext(model: string, type?: string): string {
  if (type === "text-to-music" || /music|lyria/.test(model)) return "mp3";
  if (type === "text-to-text") return "txt";
  if (/video|veo|seedance|i2v|t2v|lipsync|infinitetalk|sam3/.test(model) && !/image(?!-to-video)/.test(model)) return "mp4";
  return "jpg";
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}

const realFetch = globalThis.fetch;
globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
  const u = new URL(url);
  const method = (init?.method || "GET").toUpperCase();
  const body = typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : {};

  // ---- fake CDN ----
  if (u.hostname === "cdn.mock") return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 });
  if (u.hostname === "localhost" || u.hostname === "127.0.0.1") return new Response(new Uint8Array([1]), { status: 200 });

  // ---- LLM (WaveSpeed / OpenAI / Gemini chat completions) ----
  if (u.pathname.endsWith("/chat/completions")) {
    const provider = u.hostname.includes("openai") ? "openai-llm" : u.hostname.includes("googleapis") ? "gemini-llm" : "wavespeed-llm";
    if (provider === "openai-llm" && openaiFails) return new Response("down", { status: 500 });
    calls.push({ provider, model: String(body.model), body });
    if (provider === "wavespeed-llm" && wavespeedFails) return new Response("upstream down", { status: 503 });
    const system = String((body.messages as Array<{ content: string }>)[0].content);
    const content = /whiteboard/i.test(system) ? "```json\n" + JSON.stringify(WHITEBOARD_PLAN) + "\n```" : "this is not json";
    return json({ choices: [{ message: { content } }] });
  }

  // ---- WaveSpeed media ----
  if (u.hostname === "api.wavespeed.ai") {
    if (method === "POST") {
      const model = u.pathname.replace("/api/v3/", "");
      calls.push({ provider: "wavespeed", model, body });
      if (wavespeedFails) return new Response("upstream down", { status: 503 });
      const id = `ws${nextId++}`;
      jobs.set(id, { provider: "wavespeed", model });
      return json({ data: { id, urls: { get: `https://api.wavespeed.ai/api/v3/predictions/${id}/result` } } });
    }
    const id = u.pathname.split("/")[4];
    const job = jobs.get(id)!;
    return json({ data: { id, status: "completed", outputs: [`https://cdn.mock/${id}.${ext(job.model)}`] } });
  }

  // ---- Renderful ----
  if (u.hostname === "api.renderful.ai") {
    if (method === "GET" && u.pathname.endsWith("/models")) {
      return json({ models: [
        { id: "seedream-4.5", capabilities: { resolutions: ["2048*2048", "2304*1728", "1728*2304", "2560*1440", "1440*2560"] } },
        { id: "seedance-2.0-i2v", capabilities: { aspect_ratios: ["16:9", "9:16", "1:1"], resolutions: ["480p", "720p", "1080p"], durations: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] } },
      ] });
    }
    if (method === "POST") {
      const model = String(body.model);
      calls.push({ provider: "renderful", model, type: String(body.type), body });
      if (!body.type) return json({ error: "type is required" }, 400);
      const id = `rf${nextId++}`;
      jobs.set(id, { provider: "renderful", model, type: String(body.type) });
      return json({ id, status: "queued" });
    }
    const id = u.pathname.split("/").pop()!;
    const job = jobs.get(id)!;
    if (job.type === "text-to-text") {
      return json({ id, status: "completed", outputs: [/whiteboard/i.test(JSON.stringify(calls)) ? JSON.stringify(WHITEBOARD_PLAN) : "not json"] });
    }
    return json({ id, status: "completed", outputs: [`https://cdn.mock/${id}.${ext(job.model, job.type)}`] });
  }

  // ---- Deepgram TTS + STT ----
  if (u.hostname === "api.deepgram.com") {
    if (u.pathname === "/v1/speak") return new Response(new Uint8Array(2000), { status: 200 });
    const words = "this is a mocked narration line for the test".split(" ").map((word, i) => ({ word, start: i * 0.4, end: i * 0.4 + 0.35 }));
    return json({ results: { channels: [{ alternatives: [{ words }] }] } });
  }

  throw new Error(`[e2e-mock] unexpected network call: ${method} ${url}`);
}) as typeof fetch;
void realFetch;

// ---------------------------------------------------------------------------
let failures = 0;
function check(cond: unknown, label: string) {
  if (cond) console.log(`   ok   ${label}`);
  else { failures++; console.log(`   FAIL ${label}`); }
}

interface TimelineLike {
  elements?: Array<{ startMs: number; endMs: number; imageUrl?: string; videoUrl?: string }>;
  audio?: Array<{ startMs: number; endMs: number; audioUrl: string }>;
  words?: Array<{ startMs: number; endMs: number }>;
  width?: number;
  height?: number;
}

function validateTimeline(name: string, t: TimelineLike) {
  const els = t.elements || [];
  check(els.length > 0, `${name}: has elements (${els.length})`);
  let prev = 0;
  let ordered = true;
  for (const e of els) {
    if (!(e.endMs > e.startMs) || e.startMs < prev) ordered = false;
    prev = e.endMs;
  }
  check(ordered, `${name}: element times are positive and ordered`);
  const urls = [
    ...els.flatMap((e) => [e.imageUrl, e.videoUrl]),
    ...(t.audio || []).map((a) => a.audioUrl),
  ].filter(Boolean) as string[];
  check(urls.every((x) => /^https?:\/\//.test(x)), `${name}: every asset URL is absolute http(s)`);
  check(!JSON.stringify(t).includes("NaN") && !JSON.stringify(t).includes("null,null"), `${name}: no NaN values`);
  check(Boolean(t.width && t.height), `${name}: has dimensions`);
}

async function runPipelines(label: string) {
  console.log(`\n=== ${label} ===`);
  const common = { assetBaseUrl: "http://localhost:3001", onProgress: () => {}, onStage: () => {} };
  const mods = {
    whiteboard: await import("../src/lib/whiteboard-pipeline"),
    stickman: await import("../src/lib/stickman-pipeline"),
    comic: await import("../src/lib/comic-pipeline"),
    zack: await import("../src/lib/zack-d-pipeline"),
    vox: await import("../src/lib/vox-pipeline"),
    t2v: await import("../src/lib/wavespeed-timeline"),
  };

  const runs: Array<[string, () => Promise<unknown>]> = [
    ["Whiteboard (slideshow)", () => mods.whiteboard.generateWhiteboardVideoTimeline({ prompt: "How do rainbows form?", animationStyle: "slideshow", music: true }, common)],
    ["Whiteboard (animated)", () => mods.whiteboard.generateWhiteboardVideoTimeline({ prompt: "How do rainbows form?", animationStyle: "animated" }, common)],
    ["Stickman (slideshow)", () => mods.stickman.generateStickmanExplainerTimeline({ prompt: "Why is the sky blue?", music: true }, common)],
    ["Stickman (animated)", () => mods.stickman.generateStickmanExplainerTimeline({ prompt: "Why is the sky blue?", animation: "animated" }, common)],
    ["ComicDrama", () => mods.comic.generateComicDramaVideoTimeline({ prompt: "A knight finds a dragon egg", music: true }, common)],
    ["ZackD", () => mods.zack.generateZackDVideoTimeline({ prompt: "Do goldfish have 3 second memory?", music: true }, common)],
    ["Vox", () => mods.vox.generateVoxVideoTimeline({ prompt: "The history of the paperclip", music: true }, common)],
    ["TextToVideo", () => mods.t2v.generateWavespeedVideoTimeline("Facts about octopuses", "octopuses", undefined, "9:16", common)],
  ];

  for (const [name, run] of runs) {
    try {
      const timeline = (await run()) as TimelineLike;
      validateTimeline(name, timeline);
    } catch (err) {
      failures++;
      console.log(`   FAIL ${name}: threw ${err instanceof Error ? err.message : err}`);
    }
  }
}

function resetEnv(env: Record<string, string | undefined>) {
  for (const k of ["WAVESPEED_API_KEY", "RENDERFUL_API_KEY", "OPENAI_API_KEY", "DEEPGRAM_API_KEY", "ELEVENLABS_API_KEY", "MEDIA_PROVIDER", "LLM_PROVIDER", "GEMINI_API_KEY", "GOOGLE_API_KEY"]) delete process.env[k];
  for (const [k, v] of Object.entries(env)) if (v !== undefined) process.env[k] = v;
  calls.length = 0;
}

async function main() {
  // 1) WaveSpeed only
  resetEnv({ WAVESPEED_API_KEY: "ws-test", DEEPGRAM_API_KEY: "dg-test" });
  wavespeedFails = false;
  await runPipelines("WaveSpeed only");
  check(calls.some((c) => c.provider === "wavespeed" && /seedream/.test(c.model)), "wavespeed image calls were made");
  check(calls.some((c) => c.provider === "wavespeed" && c.model === "alibaba/happywan/image-to-video"), "narrated modes use HappyWan image-to-video");
  check(calls.some((c) => c.provider === "wavespeed" && c.model === "alibaba/happywan/text-to-video"), "TextToVideo uses HappyWan text-to-video");
  check(!calls.some((c) => c.provider === "renderful"), "no Renderful calls");

  // 2) Renderful only
  resetEnv({ RENDERFUL_API_KEY: "sk_test", DEEPGRAM_API_KEY: "dg-test" });
  await runPipelines("Renderful only");
  const rf = calls.filter((c) => c.provider === "renderful");
  check(rf.length > 0 && !calls.some((c) => c.provider === "wavespeed"), "only Renderful media calls were made");
  check(rf.every((c) => c.type), "every Renderful request carries a `type`");
  check(rf.some((c) => c.model === "wan-2.7-i2v") && rf.some((c) => c.model === "wan-2.7-t2v"), "HappyWan falls back to Wan 2.7 on Renderful");
  check(rf.some((c) => c.type === "text-to-image"), "text-to-image requests sent");
  check(rf.some((c) => c.type === "text-to-text"), "LLM planning went through text-to-text");
  check(rf.some((c) => c.type === "text-to-music"), "music mapped to a Renderful music model");

  // 3) Both keys, WaveSpeed down -> Renderful takes over
  resetEnv({ WAVESPEED_API_KEY: "ws-test", RENDERFUL_API_KEY: "sk_test", DEEPGRAM_API_KEY: "dg-test" });
  wavespeedFails = true;
  await runPipelines("Both keys, WaveSpeed failing (fallback to Renderful)");
  check(calls.some((c) => c.provider === "renderful"), "Renderful served requests after WaveSpeed failed");
  wavespeedFails = false;

  // 4) OpenAI-key-only LLM + WaveSpeed media
  resetEnv({ WAVESPEED_API_KEY: "ws-test", DEEPGRAM_API_KEY: "dg-test" });
  process.env.LLM_PROVIDER = "openai";
  process.env.OPENAI_API_KEY = "sk-test";
  console.log("\n=== OpenAI LLM selected ===");
  const { chatCompletion } = await import("../src/lib/llm");
  const text = await chatCompletion({ system: "whiteboard", user: "x", json: true });
  check(text.includes("scenes"), "LLM_PROVIDER=openai routes planning to api.openai.com");
  check(calls.some((c) => c.provider === "openai-llm"), "OpenAI endpoint was called");

  // Renderful request normalisation against model capabilities
  console.log("\n=== Renderful normalisation ===");
  const { normalizeForModel, toRenderfulBody } = await import("../src/lib/renderful");
  const img = normalizeForModel("text-to-image", toRenderfulBody("text-to-image", { prompt: "p", size: "1080*1920" }), { resolutions: ["2048*2048", "1728*2304", "1440*2560"] });
  check(img.resolution === "1440*2560" && img.aspect_ratio === undefined && img._size === undefined, "size-style image model gets a 9:16 size, no aspect_ratio");
  const vid = normalizeForModel("image-to-video", toRenderfulBody("image-to-video", { prompt: "p", image: "https://x/y.jpg", duration: 3, resolution: "720P", aspect_ratio: "9:16" }), { aspect_ratios: ["16:9", "9:16"], resolutions: ["720p", "1080p"], durations: [4, 6, 8] });
  check(vid.duration === 4 && vid.resolution === "720p" && vid.aspect_ratio === "9:16", "video duration/resolution snapped to model capabilities");
  const k = normalizeForModel("text-to-image", toRenderfulBody("text-to-image", { prompt: "p", size: "1920*1080" }), { aspect_ratios: ["1:1", "16:9"], resolutions: ["1K", "2K"] });
  check(k.aspect_ratio === "16:9" && k.resolution === "2K", "1K/2K image model picks 16:9 + 2K");

  // 5) Gemini alone, and OpenAI failing -> Gemini fallback
  resetEnv({ GEMINI_API_KEY: "g-test" });
  const gem = await chatCompletion({ system: "whiteboard", user: "x", json: true });
  check(gem.includes("scenes") && calls.some((c) => c.provider === "gemini-llm"), "Gemini-only key routes to Gemini");
  resetEnv({ OPENAI_API_KEY: "sk-test", GEMINI_API_KEY: "g-test" });
  openaiFails = true;
  const fb = await chatCompletion({ system: "whiteboard", user: "x", json: true });
  openaiFails = false;
  check(fb.includes("scenes") && calls.some((c) => c.provider === "gemini-llm"), "OpenAI failure falls back to Gemini");

  // 6) Webhook SSRF guard
  console.log("\n=== Webhook guard ===");
  const { isSafeWebhookUrl } = await import("../render-server/queue");
  check(isSafeWebhookUrl("https://hooks.example.com/a"), "public https webhook allowed");
  for (const bad of ["http://localhost:3000/x", "http://127.0.0.1/x", "http://169.254.169.254/latest", "http://10.0.0.5/x", "http://192.168.1.2/x", "http://[::1]/x", "file:///etc/passwd", "ftp://example.com"]) {
    check(!isSafeWebhookUrl(bad), `blocked ${bad}`);
  }

  console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll checks passed");
  process.chdir(os.tmpdir());
  try { fs.rmSync(scratch, { recursive: true, force: true }); } catch { /* best effort */ }
  process.exit(failures ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
