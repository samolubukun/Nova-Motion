import {
  EDIT_MODELS,
  IMAGE_MODELS,
  LIPSYNC_MODELS,
  SPEECH_MODELS,
  VIDEO_MODELS,
} from "../src/lib/catalog/models";

async function checkWaveSpeedId(id: string): Promise<{ ok: boolean; status: number }> {
  try {
    const res = await fetch(`https://wavespeed.ai/models/${id}/llms.txt`, {
      method: "GET",
      signal: AbortSignal.timeout(15000),
    });
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: 0 };
  }
}

async function fetchRenderfulCatalog(): Promise<Set<string>> {
  const res = await fetch("https://api.renderful.ai/api/v1/models", {
    method: "GET",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    throw new Error(`Renderful models catalog returned ${res.status}`);
  }
  const data = (await res.json()) as
    | Array<{ id?: string; slug?: string }>
    | { data?: Array<{ id?: string; slug?: string }>; models?: Array<{ id?: string; slug?: string }> };
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data?.models)
        ? data.models
        : [];
  const ids = new Set<string>();
  for (const item of list) {
    if (typeof item.id === "string") ids.add(item.id);
    if (typeof item.slug === "string") ids.add(item.slug);
  }
  return ids;
}

async function main() {
  const wsIds = new Set<string>();
  const rfIds = new Set<string>();

  for (const m of VIDEO_MODELS) {
    for (const v of Object.values(m.wavespeed)) if (v) wsIds.add(v);
    for (const v of Object.values(m.renderful ?? {})) if (v) rfIds.add(v);
  }
  for (const m of EDIT_MODELS) {
    wsIds.add(m.wavespeed);
    if (m.renderful) rfIds.add(m.renderful);
  }
  for (const m of IMAGE_MODELS) {
    for (const v of Object.values(m.wavespeed)) if (v) wsIds.add(v);
    for (const v of Object.values(m.renderful ?? {})) if (v) rfIds.add(v);
  }
  for (const m of SPEECH_MODELS) {
    wsIds.add(m.wavespeed);
    if (m.renderful) rfIds.add(m.renderful);
  }
  for (const m of LIPSYNC_MODELS) {
    wsIds.add(m.wavespeed);
    if (m.renderful) rfIds.add(m.renderful);
  }

  let misses = 0;

  console.log("=== WaveSpeed Model Check ===");
  for (const id of Array.from(wsIds).sort()) {
    const { ok, status } = await checkWaveSpeedId(id);
    console.log(`${ok ? "OK  " : "MISS"} [${status}] ${id}`);
    if (!ok) misses += 1;
  }

  console.log("\n=== Renderful Model Check ===");
  const rfCatalog = await fetchRenderfulCatalog();
  for (const id of Array.from(rfIds).sort()) {
    const ok = rfCatalog.has(id);
    console.log(`${ok ? "OK  " : "MISS"} ${id}`);
    if (!ok) misses += 1;
  }

  if (misses > 0) {
    console.error(`\n${misses} model id(s) missing.`);
    process.exit(1);
  }
  console.log("\nAll model ids verified.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
