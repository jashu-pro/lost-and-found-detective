import { GoogleGenAI } from "@google/genai";
import { withTimeout } from "@/lib/utils";

const GEMINI_MODELS = ["gemini-4-hydrogen", "gemini-2.5-flash"] as const;

export interface GeminiJsonCallOptions {
  apiKey: string;
  input: unknown;
  schema: Record<string, unknown>;
  timeoutMs?: number;
}

/**
 * Runs a structured JSON Gemini Interactions API call across ordered fallback
 * models with per-model timeout protection.
 */
export async function callGeminiWithFallback(
  opts: GeminiJsonCallOptions
): Promise<{ outputText: string; modelUsed: string }> {
  const ai = new GoogleGenAI({ apiKey: opts.apiKey });
  const timeoutMs = opts.timeoutMs ?? 7000;
  let lastError: unknown;

  for (const model of GEMINI_MODELS) {
    try {
      const response = await withTimeout(
        ai.interactions.create({
          model,
          input: opts.input as string,
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: opts.schema,
          },
        }),
        timeoutMs
      );

      return {
        outputText: response.output_text || "{}",
        modelUsed: model,
      };
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini models failed or timed out");
}
