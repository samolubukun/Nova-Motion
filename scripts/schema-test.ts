import assert from "node:assert/strict";
import { GenerationSettingsSchema } from "../shared/generation-schema";

const validSamples = [
  {
    kind: "video",
    prompt: "A lighthouse in a storm",
    model: "wan-3.0",
    preset: "dolly-zoom",
    duration: 5,
    aspectRatio: "16:9",
    resolution: "720p",
    audio: true,
    enhance: false,
  },
  {
    kind: "video-edit",
    mode: "motion-transfer",
    model: "seedance-2.5-edit",
    prompt: "Keep the dance, change the outfit",
    clip: "https://example.com/clip.mp4",
    clipDuration: 6,
    references: ["https://example.com/ref.png"],
    resolution: "720p",
  },
  {
    kind: "image",
    prompt: "Minimal studio product shot",
    model: "seedream-4.5",
    aspectRatio: "1:1",
    count: 2,
    references: [],
  },
  {
    kind: "audio",
    prompt: "Welcome to Nova Motion.",
    model: "eleven-v4",
    voice: "21m00Tcm4TlvDq8ikWAM",
  },
  {
    kind: "cinema",
    prompt: "Rainy neon alley",
    genre: "noir",
    camera: "35mm",
    lens: "anamorphic",
    focal: "auto",
    aperture: "auto",
    movement: "auto",
    lighting: "auto",
    duration: 5,
    aspectRatio: "16:9",
    resolution: "480p",
    audio: true,
  },
  {
    kind: "lipsync",
    prompt: "Hello there, welcome back.",
    portrait: "https://example.com/face.jpg",
    model: "seedance-2.5-lipsync",
    voice: "warm",
    delivery: "natural",
    duration: 5,
    aspectRatio: "9:16",
    resolution: "480p",
  },
  {
    kind: "marketing",
    prompt: "Show the bottle rotating on marble",
    format: "ugc",
    products: ["https://example.com/product.jpg"],
    duration: 5,
    aspectRatio: "9:16",
    resolution: "480p",
  },
];

for (const sample of validSamples) {
  const res = GenerationSettingsSchema.safeParse(sample);
  assert.equal(res.success, true, `Expected valid ${sample.kind}: ${JSON.stringify(res)}`);
}

// Rejection cases
const invalidSamples: Array<[string, unknown]> = [
  [
    "endFrame without startFrame",
    { ...validSamples[0], model: "seedance-2.5", endFrame: "https://example.com/end.png" },
  ],
  [
    "endFrame on unsupported model",
    {
      ...validSamples[0],
      model: "wan-3.0",
      startFrame: "https://example.com/s.png",
      endFrame: "https://example.com/e.png",
    },
  ],
  [
    "path traversal in upload key",
    { ...validSamples[1], clip: "uploads/../secret.mp4" },
  ],
  [
    "edit with empty prompt and no references",
    { ...validSamples[1], prompt: "", references: [] },
  ],
  [
    "image count > 4",
    { ...validSamples[2], count: 5 },
  ],
  [
    "lipsync line over char budget",
    { ...validSamples[5], prompt: "x".repeat(200), duration: 4 },
  ],
  [
    "marketing with 0 products",
    { ...validSamples[6], products: [] },
  ],
  [
    "marketing with 4 products",
    {
      ...validSamples[6],
      products: [
        "https://example.com/1.png",
        "https://example.com/2.png",
        "https://example.com/3.png",
        "https://example.com/4.png",
      ],
    },
  ],
];

for (const [label, sample] of invalidSamples) {
  const res = GenerationSettingsSchema.safeParse(sample);
  assert.equal(res.success, false, `Expected rejection for: ${label}`);
}

console.log("ok");
