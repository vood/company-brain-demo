/**
 * The single seam where the pipeline talks to a model.
 *
 * Everything about how we constrain the model lives here:
 *   - output is forced through a **tool schema** (generated from Zod), so the model
 *     returns structured data, never prose we have to parse;
 *   - the result is **validated** against the same Zod schema and **retried** with the
 *     validation error fed back on failure;
 *   - calls go through the {@link readCache}/{@link writeCache} boundary, so a
 *     populated cache means zero network and full reproducibility.
 *
 * If `ANTHROPIC_API_KEY` is unset and the call misses the cache, we fail loudly with
 * an actionable message rather than silently degrading — a half-built brain is worse
 * than an obvious error.
 */
import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { readCache, writeCache, type CacheKey } from "./cache.js";

/** Thrown when a document needs extraction but there's neither a cache hit nor a key. */
export class MissingExtractionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MissingExtractionError";
  }
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new MissingExtractionError(
        "ANTHROPIC_API_KEY is not set and the request missed the cache.\n" +
          "The checked-in cache reproduces the shipped bundle offline; you only need a\n" +
          "key to (re-)extract a document whose content changed. Set ANTHROPIC_API_KEY\n" +
          "to ingest new or edited files.",
      );
    }
    client = new Anthropic({ apiKey });
  }
  return client;
}

export interface StructuredCallOptions<T> {
  model: string;
  system: string;
  user: string;
  /** Name of the single tool the model is forced to call. */
  toolName: string;
  toolDescription: string;
  /** JSON Schema for the tool input (generated from Zod elsewhere). */
  inputSchema: Record<string, unknown>;
  /** Zod schema that validates (and types) the tool input. Input type is unconstrained
   * (schemas with defaults have an input type that differs from their output type). */
  validator: z.ZodType<T, z.ZodTypeDef, unknown>;
  /** Images to include alongside the text (for vision extraction of charts/screenshots). */
  images?: { mediaType: "image/jpeg" | "image/png"; dataBase64: string }[];
  /** Cache key; when present the call is memoized to disk. */
  cacheKey?: CacheKey;
  maxRetries?: number;
  maxTokens?: number;
}

/**
 * Force the model to produce a single tool call whose input validates against
 * `validator`, returning the parsed, typed value.
 */
export async function structuredCall<T>(opts: StructuredCallOptions<T>): Promise<T> {
  if (opts.cacheKey) {
    const cached = await readCache(opts.cacheKey);
    if (cached !== null) {
      const parsed = opts.validator.safeParse(cached);
      // A cached payload that no longer matches the schema (e.g. schema evolved) is
      // treated as a miss so it gets re-extracted rather than trusted.
      if (parsed.success) return parsed.data;
    }
  }

  const anthropic = getClient();
  const maxRetries = opts.maxRetries ?? 2;
  let lastError = "";

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const correction =
      attempt === 0
        ? ""
        : `\n\nYour previous response failed validation:\n${lastError}\n` +
          "Return a corrected tool call that satisfies the schema exactly.";

    const content: Array<Anthropic.TextBlockParam | Anthropic.ImageBlockParam> = [
      { type: "text", text: opts.user + correction },
      ...(opts.images ?? []).map(
        (img): Anthropic.ImageBlockParam => ({
          type: "image",
          source: { type: "base64", media_type: img.mediaType, data: img.dataBase64 },
        }),
      ),
    ];

    const response = await anthropic.messages.create({
      model: opts.model,
      max_tokens: opts.maxTokens ?? 8192,
      system: opts.system,
      tools: [
        {
          name: opts.toolName,
          description: opts.toolDescription,
          input_schema: opts.inputSchema as Anthropic.Tool.InputSchema,
        },
      ],
      tool_choice: { type: "tool", name: opts.toolName },
      messages: [{ role: "user", content }],
    });

    const toolUse = response.content.find(
      (block): block is Anthropic.ToolUseBlock => block.type === "tool_use",
    );
    if (!toolUse) {
      lastError = "No tool_use block in the response.";
      continue;
    }

    const parsed = opts.validator.safeParse(toolUse.input);
    if (parsed.success) {
      if (opts.cacheKey) await writeCache(opts.cacheKey, toolUse.input);
      return parsed.data;
    }
    lastError = JSON.stringify(parsed.error.issues, null, 2);
  }

  throw new Error(
    `structuredCall(${opts.toolName}) failed after ${maxRetries + 1} attempts. ` +
      `Last validation error:\n${lastError}`,
  );
}

/** Plain text completion, used for optional query-time synthesis. */
export async function textCall(opts: {
  model: string;
  system: string;
  user: string;
  maxTokens?: number;
}): Promise<string> {
  const anthropic = getClient();
  const response = await anthropic.messages.create({
    model: opts.model,
    max_tokens: opts.maxTokens ?? 2048,
    system: opts.system,
    messages: [{ role: "user", content: opts.user }],
  });
  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("\n");
}

export function hasApiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}
