/**
 * Shared LLM caller for every pipeline's planning step (story / storyboard /
 * screenplay JSON). Providers, tried in order (LLM_PROVIDER=auto, default):
 *
 *   1. WaveSpeed  — OpenAI-compatible chat endpoint (needs WAVESPEED_API_KEY)
 *   2. Renderful  — unified `text-to-text` generation (needs RENDERFUL_API_KEY)
 *   3. OpenAI     — api.openai.com chat completions (needs OPENAI_API_KEY)
 *   4. Gemini     — Google's OpenAI-compatible endpoint (needs GEMINI_API_KEY)
 *
 * Set LLM_PROVIDER=wavespeed|renderful|openai|gemini to pin one. Each configured
 * provider is a fallback for the one before it.
 */
import { hasRenderfulKey, renderfulChat } from "./renderful";

export const WAVESPEED_LLM_URL = "https://llm.wavespeed.ai/v1/chat/completions";
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
const geminiKey = () => process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

export type ChatContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export interface ChatOptions {
  system: string;
  user: string;
  /** Optional image URLs forwarded as image_url content parts to vision-capable providers. */
  images?: string[];
  temperature?: number;
  /** Ask for a JSON object (response_format json_object where supported). */
  json?: boolean;
  timeoutMs?: number;
  /** WaveSpeed chat URL override (per-pipeline *_LLM_URL env vars). */
  url?: string;
  /** WaveSpeed model override (per-pipeline *_LLM_MODEL env vars). */
  model?: string;
}

type ProviderName = "wavespeed" | "renderful" | "openai" | "gemini";

export function llmProviders(): ProviderName[] {
  const pinned = process.env.LLM_PROVIDER as ProviderName | "auto" | undefined;
  const available: ProviderName[] = [];
  if (process.env.WAVESPEED_API_KEY) available.push("wavespeed");
  if (hasRenderfulKey()) available.push("renderful");
  if (process.env.OPENAI_API_KEY) available.push("openai");
  if (geminiKey()) available.push("gemini");
  if (pinned && pinned !== "auto") {
    return available.includes(pinned) ? [pinned, ...available.filter((p) => p !== pinned)] : available;
  }
  return available;
}

async function openAiStyle(
  url: string,
  apiKey: string,
  model: string,
  opts: ChatOptions
): Promise<string> {
  const userContent: string | ChatContentPart[] =
    opts.images && opts.images.length > 0
      ? [
          { type: "text", text: opts.user },
          ...opts.images.map((imageUrl) => ({
            type: "image_url" as const,
            image_url: { url: imageUrl },
          })),
        ]
      : opts.user;

  const send = async (withJson: boolean) =>
    fetch(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        temperature: opts.temperature ?? 0.7,
        ...(withJson ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: userContent },
        ],
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 120000),
    });

  let res = await send(Boolean(opts.json));
  if (!res.ok && opts.json && (res.status === 400 || res.status === 422)) {
    // Some models reject JSON mode — retry as plain text (callers extract JSON).
    res = await send(false);
  }
  if (!res.ok) throw new Error(`LLM error ${res.status}: ${await res.text()}`);
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("LLM returned empty content");
  return content;
}

/** Run a chat completion through the first working provider. */
export async function chatCompletion(opts: ChatOptions): Promise<string> {
  const providers = llmProviders();
  if (!providers.length) {
    throw new Error(
      "No LLM provider configured: set WAVESPEED_API_KEY, RENDERFUL_API_KEY, OPENAI_API_KEY or GEMINI_API_KEY."
    );
  }
  let lastErr: unknown;
  for (const provider of providers) {
    try {
      if (provider === "wavespeed") {
        return await openAiStyle(
          opts.url || WAVESPEED_LLM_URL,
          process.env.WAVESPEED_API_KEY as string,
          opts.model || process.env.WAVESPEED_LLM_MODEL || "deepseek/deepseek-v4-flash",
          opts
        );
      }
      if (provider === "renderful") {
        return await renderfulChat({
          system: opts.json ? `${opts.system}\n\nRespond with a single valid JSON object only.` : opts.system,
          user: opts.user,
          temperature: opts.temperature,
          timeoutMs: opts.timeoutMs,
        });
      }
      if (provider === "gemini") {
        return await openAiStyle(
          GEMINI_URL,
          geminiKey() as string,
          process.env.GEMINI_LLM_MODEL || "gemini-2.5-flash",
          opts
        );
      }
      return await openAiStyle(
        OPENAI_URL,
        process.env.OPENAI_API_KEY as string,
        process.env.OPENAI_LLM_MODEL || "gpt-4o-mini",
        opts
      );
    } catch (err) {
      lastErr = err;
      console.warn(`[LLM] ${provider} failed: ${err instanceof Error ? err.message : err}`);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("All LLM providers failed");
}

/**
 * Fail-soft director helper used by studio runners (Cinema, Marketing, Edit, Video).
 * Never throws: logs the error and returns `fallback` so a prompt-writer failure
 * never aborts or double-bills a generation.
 */
export async function directorText(opts: {
  system: string;
  user: string;
  images?: string[];
  fallback: string;
  temperature?: number;
  timeoutMs?: number;
}): Promise<string> {
  try {
    const out = await chatCompletion({
      system: opts.system,
      user: opts.user,
      images: opts.images,
      temperature: opts.temperature ?? 0.6,
      timeoutMs: opts.timeoutMs ?? 30000,
    });
    const trimmed = out.trim();
    return trimmed.length > 0 ? trimmed : opts.fallback;
  } catch (err) {
    console.warn(
      "[Director] Falling back to template prompt:",
      err instanceof Error ? err.message : err
    );
    return opts.fallback;
  }
}

/**
 * Drop-in for the OpenAI `chat/completions` calls used by the script-writing
 * steps of the OpenAI-era modes. When OPENAI_API_KEY is absent (or the caller
 * is routed here), the request runs through WaveSpeed / Renderful instead and
 * the result is returned in OpenAI response shape.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function chatCompletionsShim(payload: any): Promise<{ choices: Array<{ message: { content: string } }> }> {
  const messages = (payload?.messages || []) as Array<{ role: string; content: string }>;
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const rest = messages.filter((m) => m.role !== "system");
  const user =
    rest.length === 1 ? rest[0].content : rest.map((m) => `[${m.role}]\n${m.content}`).join("\n\n");
  const content = await chatCompletion({
    system,
    user,
    temperature: typeof payload?.temperature === "number" ? payload.temperature : undefined,
    json: Boolean(payload?.response_format),
  });
  return { choices: [{ message: { content } }] };
}
