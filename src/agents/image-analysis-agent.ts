import { GoogleGenAI } from "@google/genai";
import type {
  ImageAnalysisAgentInput,
  ImageAnalysisAgentOutput,
} from "./types";
import type { ImageAnalysisResult } from "@/types";
import { withTimeout } from "@/lib/utils";

const GEMINI_MODEL = "gemini-4-hydrogen";

/**
 * 2. IMAGE ANALYSIS AGENT
 * Analyses uploaded item images using Gemini Vision (Interactions API)
 * and extracts structured JSON visual characteristics.
 */
export async function runImageAnalysisAgent(
  input: ImageAnalysisAgentInput
): Promise<ImageAnalysisAgentOutput> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.includes("your-gemini-api-key")) {
    const fallback: ImageAnalysisResult = {
      objectType: input.itemNameHint || "Personal Belonging",
      primaryColors: ["Unspecified (GEMINI_API_KEY not configured)"],
      shape: "Standard form factor",
      brandMarkings: [],
      distinguishingFeatures: [
        "Set GEMINI_API_KEY in .env.local to enable live Gemini Vision analysis",
      ],
      condition: "Unknown",
      summary:
        "Image uploaded. Configure GEMINI_API_KEY to extract visual characteristics automatically.",
      modelUsed: "offline-fallback",
    };
    return { analysis: fallback, usedGemini: false };
  }

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `Analyze this campus lost-and-found item image${
    input.itemNameHint ? ` (user hint: "${input.itemNameHint}")` : ""
  }. Extract objective visual characteristics: object type, primary colors, shape, visible brand markings, distinguishing features (stickers, scratches, cases, tags), condition, and a concise 1-sentence visual summary.`;

  const response = await withTimeout(
    ai.interactions.create({
      model: GEMINI_MODEL,
      input: [
        { type: "text", text: prompt },
        {
          type: "image",
          data: input.imageBase64,
          mime_type: input.mimeType,
        },
      ],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            objectType: { type: "string" },
            primaryColors: { type: "array", items: { type: "string" } },
            shape: { type: "string" },
            brandMarkings: { type: "array", items: { type: "string" } },
            distinguishingFeatures: { type: "array", items: { type: "string" } },
            condition: { type: "string" },
            summary: { type: "string" },
          },
          required: [
            "objectType",
            "primaryColors",
            "shape",
            "brandMarkings",
            "distinguishingFeatures",
            "condition",
            "summary",
          ],
        },
      },
    }),
    8000
  );

  const rawText = response.output_text || "{}";
  const parsed = JSON.parse(rawText) as ImageAnalysisResult;
  parsed.modelUsed = GEMINI_MODEL;

  return { analysis: parsed, usedGemini: true };
}
