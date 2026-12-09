import { GoogleGenAI } from "@google/genai";
import type { MatchingAgentInput, MatchingAgentOutput } from "./types";
import type { PublicItem } from "@/types";
import { withTimeout } from "@/lib/utils";

const GEMINI_MODEL = "gemini-4-hydrogen";

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection++;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : Math.round((intersection / union) * 100);
}

function computeDeterministicScores(lost: PublicItem, found: PublicItem) {
  const categoryScore =
    lost.category.toLowerCase() === found.category.toLowerCase() ? 100 : 20;

  const locationScore =
    lost.location.toLowerCase() === found.location.toLowerCase()
      ? 100
      : jaccardSimilarity(tokenize(lost.location), tokenize(found.location));

  const hoursDiff =
    Math.abs(
      new Date(lost.event_at).getTime() - new Date(found.event_at).getTime()
    ) /
    (1000 * 60 * 60);
  const timeScore =
    hoursDiff <= 6
      ? 100
      : hoursDiff <= 24
      ? 85
      : hoursDiff <= 72
      ? 65
      : hoursDiff <= 168
      ? 45
      : 20;

  const lostDescTokens = tokenize(
    `${lost.item_name} ${lost.description} ${lost.colour} ${lost.brand || ""}`
  );
  const foundDescTokens = tokenize(
    `${found.item_name} ${found.description} ${found.colour}`
  );
  const descriptionScore = Math.min(
    100,
    Math.max(15, jaccardSimilarity(lostDescTokens, foundDescTokens) + 20)
  );

  // Visual characteristic heuristic (comparing AI-extracted tags + colour)
  const lostVisual = tokenize(
    `${lost.colour} ${lost.ai_analysis?.objectType || ""} ${
      lost.ai_analysis?.primaryColors?.join(" ") || ""
    } ${lost.ai_analysis?.brandMarkings?.join(" ") || ""} ${
      lost.ai_analysis?.distinguishingFeatures?.join(" ") || ""
    }`
  );
  const foundVisual = tokenize(
    `${found.colour} ${found.ai_analysis?.objectType || ""} ${
      found.ai_analysis?.primaryColors?.join(" ") || ""
    } ${found.ai_analysis?.brandMarkings?.join(" ") || ""} ${
      found.ai_analysis?.distinguishingFeatures?.join(" ") || ""
    }`
  );
  const imageScore =
    lost.image_url && found.image_url
      ? Math.min(100, Math.max(25, jaccardSimilarity(lostVisual, foundVisual) + 25))
      : Math.min(80, Math.max(20, jaccardSimilarity(lostVisual, foundVisual) + 15));

  return {
    imageScore,
    descriptionScore,
    categoryScore,
    locationScore,
    timeScore,
  };
}

/**
 * 3. MATCHING AGENT
 * Evaluates image characteristics (35%), description (25%), category (15%),
 * location (15%), and date/time (10%). Produces heuristic scores and explanation.
 */
export async function runMatchingAgent(
  input: MatchingAgentInput
): Promise<MatchingAgentOutput> {
  const { lostItem, foundItem } = input;
  const base = computeDeterministicScores(lostItem, foundItem);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.includes("your-gemini-api-key")) {
    const weightedTotal = Math.round(
      base.imageScore * 0.35 +
        base.descriptionScore * 0.25 +
        base.categoryScore * 0.15 +
        base.locationScore * 0.15 +
        base.timeScore * 0.1
    );

    return {
      scoreBreakdown: {
        imageSimilarity: base.imageScore,
        descriptionSimilarity: base.descriptionScore,
        categorySimilarity: base.categoryScore,
        locationRelevance: base.locationScore,
        dateTimeRelevance: base.timeScore,
        weightedTotal,
        isHeuristic: true,
      },
      explanation: `Heuristic comparison between "${lostItem.item_name}" (${lostItem.location}) and "${foundItem.item_name}" (${foundItem.location}). Category score: ${base.categoryScore}%, location relevance: ${base.locationScore}%. Note: These are heuristic weights, not proof of ownership.`,
      imageEvidence:
        lostItem.image_url && foundItem.image_url
          ? `Visual metadata & colour comparison (${lostItem.colour} vs ${foundItem.colour}).`
          : "One or both reports lack an uploaded photo; visual score relies on colour and object metadata.",
      usedGemini: false,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Compare these two campus Lost & Found reports and return heuristic similarity scores (0-100) and a clear explanation.
Do NOT claim exact pixel-embedding similarity; treat visual comparison as a heuristic assessment of described/extracted visual traits.

LOST REPORT:
- Name: ${lostItem.item_name}
- Category: ${lostItem.category}
- Colour: ${lostItem.colour}
- Brand: ${lostItem.brand || "Unknown"}
- Description: ${lostItem.description}
- Location: ${lostItem.location}
- Lost At: ${lostItem.event_at}
- AI Visual Tags: ${JSON.stringify(lostItem.ai_analysis || null)}

FOUND REPORT:
- Name: ${foundItem.item_name}
- Category: ${foundItem.category}
- Colour: ${foundItem.colour}
- Description: ${foundItem.description}
- Location: ${foundItem.location}
- Found At: ${foundItem.event_at}
- AI Visual Tags: ${JSON.stringify(foundItem.ai_analysis || null)}`;

    const response = await withTimeout(
      ai.interactions.create({
        model: GEMINI_MODEL,
        input: prompt,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              imageSimilarity: { type: "integer" },
              descriptionSimilarity: { type: "integer" },
              explanation: { type: "string" },
              imageEvidence: { type: "string" },
            },
            required: [
              "imageSimilarity",
              "descriptionSimilarity",
              "explanation",
              "imageEvidence",
            ],
          },
        },
      }),
      8000
    );

    const parsed = JSON.parse(response.output_text || "{}") as {
      imageSimilarity?: number;
      descriptionSimilarity?: number;
      explanation?: string;
      imageEvidence?: string;
    };

    const imageSimilarity = Math.max(
      0,
      Math.min(100, parsed.imageSimilarity ?? base.imageScore)
    );
    const descriptionSimilarity = Math.max(
      0,
      Math.min(100, parsed.descriptionSimilarity ?? base.descriptionScore)
    );

    const weightedTotal = Math.round(
      imageSimilarity * 0.35 +
        descriptionSimilarity * 0.25 +
        base.categoryScore * 0.15 +
        base.locationScore * 0.15 +
        base.timeScore * 0.1
    );

    return {
      scoreBreakdown: {
        imageSimilarity,
        descriptionSimilarity,
        categorySimilarity: base.categoryScore,
        locationRelevance: base.locationScore,
        dateTimeRelevance: base.timeScore,
        weightedTotal,
        isHeuristic: true,
      },
      explanation:
        parsed.explanation ||
        `AI heuristic comparison yielded a ${weightedTotal}% overall score.`,
      imageEvidence:
        parsed.imageEvidence ||
        `Heuristic visual & colour comparison (${lostItem.colour} vs ${foundItem.colour}).`,
      usedGemini: true,
    };
  } catch {
    const weightedTotal = Math.round(
      base.imageScore * 0.35 +
        base.descriptionScore * 0.25 +
        base.categoryScore * 0.15 +
        base.locationScore * 0.15 +
        base.timeScore * 0.1
    );

    return {
      scoreBreakdown: {
        imageSimilarity: base.imageScore,
        descriptionSimilarity: base.descriptionScore,
        categorySimilarity: base.categoryScore,
        locationRelevance: base.locationScore,
        dateTimeRelevance: base.timeScore,
        weightedTotal,
        isHeuristic: true,
      },
      explanation: `Heuristic comparison between "${lostItem.item_name}" and "${foundItem.item_name}" (Gemini fallback).`,
      imageEvidence: `Colour & metadata comparison (${lostItem.colour} vs ${foundItem.colour}).`,
      usedGemini: false,
    };
  }
}
