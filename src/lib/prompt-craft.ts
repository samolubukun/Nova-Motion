/**
 * Builds the system prompt for the LLM that writes text-to-video shot prompts
 * (Video tool "enhance" and Cinema Studio).
 *
 * The rules are condensed and reworded from "visual-skills" by Serge Shima
 * (https://github.com/smixs/visual-skills), licensed CC BY 4.0.
 */

export interface PromptCraftOptions {
  modelId: string;
  /** Clip length in seconds. */
  duration: number;
  /** True when the model is asked to generate sound. */
  audio?: boolean;
  /** True when a start image is sent with the prompt. */
  hasStartFrame?: boolean;
}

const CORE_RULES = [
  "Put the subject and what it does first; style and mood come last.",
  "Include at least one pressure from the environment (weather, a light source, steam, a moving curtain) and one small physical action.",
  "Show feelings through the body (jaw, breath, hands, eyes). Never just name an emotion.",
  "Use physical facts, not filler such as cinematic, stunning, epic, masterpiece, beautiful lighting or dynamic camera.",
  "No contradictions.",
  "End on one clear final image.",
  "Keep every detail the user gave. Do not invent extra characters, brands, on-screen text or dialogue.",
];

function durationRule(seconds: number): string {
  if (seconds <= 6) return `The clip is ${seconds} seconds: one continuous shot with one action.`;
  if (seconds <= 10) {
    return `The clip is ${seconds} seconds: one continuous shot with at most two beats, unless the user asked for cuts.`;
  }
  return `The clip is ${seconds} seconds: at most three consecutive beats, each changing one thing, unless the user asked for something else.`;
}

function modelRules(modelId: string, audio: boolean): string[] {
  const rules: string[] = [];
  if (modelId.startsWith("veo")) {
    rules.push("The model is Veo: write plain full sentences, 50 to 150 words.");
    if (audio) {
      rules.push('Put sound on its own line starting "Audio:". Write any line the user gave as: A woman says, "..."');
    }
  } else if (modelId.startsWith("seedance")) {
    rules.push("The model is Seedance: it renders physical specifics, so make every adjective something you can see or hear.");
    if (audio) {
      rules.push('Name the sounds in the prompt, keep any spoken line short and in double quotes, and write "no music" unless the user wants music.');
    }
  } else if (audio) {
    rules.push("Name the sounds the viewer should hear.");
  }
  if (!audio) rules.push("The clip is silent: do not describe sound or dialogue.");
  return rules;
}

export function videoPromptRules(opts: PromptCraftOptions): string {
  const rules = [...CORE_RULES, durationRule(opts.duration), ...modelRules(opts.modelId, Boolean(opts.audio))];
  if (opts.hasStartFrame) {
    rules.push(
      "A start image is supplied, so the model already sees the subject and setting. Do not describe them again. Describe only movement, camera, changes in light and sound, and say to keep the subject from the first frame."
    );
  }
  return rules.map((rule) => `- ${rule}`).join("\n");
}
