/**
 * Shared narration rules and a pre-generation check for the pipelines' script /
 * storyboard step. The check runs before any media is generated, so a weak plan
 * is rewritten once while it is still cheap.
 */
import { approvalGate } from "./job-notices";
import { chatCompletion, type ChatOptions } from "./llm";

const WORDS_PER_SECOND = 2.4;

export function wordBudget(seconds: number): number {
  return Math.round(seconds * WORDS_PER_SECOND);
}

export function scriptRules(seconds?: number): string {
  const rules = [
    "Open on a hook: a surprising fact, a sharp question or a bold claim. Never open with a greeting or \"in this video\".",
    "Link ideas with \"but\" and \"so\" logic: each scene follows from or complicates the one before, never just \"and then\".",
    "Build to one clear payoff, then end on a short takeaway that adds no new information.",
    "Write spoken lines for the ear: short sentences, everyday words, with punctuation that marks pauses and emphasis.",
    "Each visual description names a concrete subject, action and setting. No filler such as stunning, modern, futuristic, dynamic or vibrant.",
    "Vary shot sizes and camera moves so neighbouring scenes never look the same.",
  ];
  if (seconds) {
    rules.push(`Keep all narration together to about ${wordBudget(seconds)} words so it fits ${seconds} seconds.`);
  }
  return `\nWriting rules:\n${rules.map((rule) => `- ${rule}`).join("\n")}`;
}

const VAGUE = /\b(stunning|breathtaking|amazing|incredible|cutting-edge|state-of-the-art|futuristic|revolutionary|in today's world|a beautiful)\b/i;
const NARRATION_KEYS = ["narration", "script", "voiceover", "dialogue"];
const VISUAL_KEYS = ["scene", "description", "visual", "visual_setup", "visual_description", "image_prompt"];

type Item = Record<string, unknown>;

function sceneList(plan: unknown): Item[] {
  let best: Item[] = [];
  const walk = (value: unknown) => {
    if (Array.isArray(value)) {
      const items = value.filter((v): v is Item => Boolean(v) && typeof v === "object" && !Array.isArray(v));
      const isScenes = items.some((item) => [...NARRATION_KEYS, ...VISUAL_KEYS].some((k) => typeof item[k] === "string"));
      if (isScenes && items.length > best.length) best = items;
      items.forEach(walk);
    } else if (value && typeof value === "object") {
      Object.values(value).forEach(walk);
    }
  };
  walk(plan);
  return best;
}

function pick(item: Item, keys: string[]): string {
  for (const key of keys) {
    const value = item[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function longestRun(values: string[]): number {
  let best = 0;
  let run = 0;
  let previous = "";
  for (const value of values) {
    run = value && value === previous ? run + 1 : value ? 1 : 0;
    previous = value;
    best = Math.max(best, run);
  }
  return best;
}

/** Lists concrete problems in a parsed plan. An empty list means it passes. */
export function checkPlan(plan: unknown, seconds?: number): string[] {
  const scenes = sceneList(plan);
  if (scenes.length === 0) return [];
  const issues: string[] = [];

  const visuals = scenes.map((s) => pick(s, VISUAL_KEYS));
  const vague = visuals.map((v) => v.match(VAGUE)?.[0]).filter(Boolean);
  if (vague.length) issues.push(`Visual descriptions use filler words (${[...new Set(vague)].join(", ")}). Name concrete things instead.`);

  const filled = visuals.filter(Boolean).map((v) => v.toLowerCase());
  if (new Set(filled).size < filled.length) issues.push("Two or more scenes have the same visual description.");

  for (const key of ["shot_size", "camera_move"]) {
    if (longestRun(scenes.map((s) => pick(s, [key]).toLowerCase())) >= 3) {
      issues.push(`Three or more scenes in a row share the same ${key.replace("_", " ")}.`);
    }
  }

  const narration = scenes.map((s) => pick(s, NARRATION_KEYS));
  const openings = narration.map((n) => n.toLowerCase().split(/\s+/).slice(0, 2).join(" ")).filter(Boolean);
  if (openings.some((o) => openings.filter((x) => x === o).length >= 3)) {
    issues.push("Three or more scenes open with the same words.");
  }
  if (/^(hi|hey|hello|welcome|in this video)\b/i.test(narration[0] ?? "")) {
    issues.push("The first line is a greeting, not a hook.");
  }
  if (seconds) {
    const words = narration.join(" ").split(/\s+/).filter(Boolean).length;
    if (words > wordBudget(seconds) * 1.35) {
      issues.push(`Narration is ${words} words; it must be about ${wordBudget(seconds)} to fit ${seconds} seconds.`);
    }
  }
  return issues;
}

function parse(content: string): unknown {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(content.slice(start, end + 1));
  } catch {
    return null;
  }
}

export function planScenes(plan: unknown): Array<{ narration: string; visual: string }> {
  return sceneList(plan).map((s) => ({ narration: pick(s, NARRATION_KEYS), visual: pick(s, VISUAL_KEYS) }));
}

async function awaitApproval(content: string): Promise<void> {
  const approve = approvalGate();
  if (!approve) return;
  const { buildPlanPreview } = await import("./plan-preview");
  const base = process.env.RENDER_SERVER_BASE_URL || "http://localhost:3001";
  await approve(await buildPlanPreview(planScenes(parse(content)), base));
}

/**
 * chatCompletion for a script/storyboard step: adds the writing rules, checks
 * the plan and asks for one rewrite if it has problems. Returns the raw text,
 * so callers parse it as before.
 */
export async function planScript(opts: ChatOptions & { seconds?: number }): Promise<string> {
  let content: string;
  try {
    content = await writePlan(opts);
  } catch (err) {
    // The pipeline will fall back to a generic outline: still ask before spending.
    await awaitApproval("");
    throw err;
  }
  await awaitApproval(content);
  return content;
}
async function writePlan(opts: ChatOptions & { seconds?: number }): Promise<string> {
  const { seconds, ...chat } = opts;
  const system = `${chat.system}${scriptRules(seconds)}`;
  const first = await chatCompletion({ ...chat, system });

  const issues = checkPlan(parse(first), seconds);
  if (issues.length === 0) return first;

  console.log(`[PlanCheck] Rewriting the plan once: ${issues.join(" ")}`);
  try {
    const second = await chatCompletion({
      ...chat,
      system,
      user: `${chat.user}\n\nYour previous plan:\n${first}\n\nRewrite it with the same JSON structure, fixing these problems:\n- ${issues.join("\n- ")}`,
    });
    const revised = parse(second);
    return revised && checkPlan(revised, seconds).length < issues.length ? second : first;
  } catch (err) {
    console.warn("[PlanCheck] Rewrite failed, keeping the first plan:", err instanceof Error ? err.message : err);
    return first;
  }
}
