import { GoogleGenAI } from "@google/genai";
import type {
  VerificationAgentGenerateInput,
  VerificationAgentGenerateOutput,
  VerificationAgentEvaluateInput,
  VerificationAgentEvaluateOutput,
} from "./types";
import { withTimeout } from "@/lib/utils";

const GEMINI_MODEL = "gemini-4-hydrogen";

/**
 * 4. VERIFICATION AGENT
 * - Generates ownership questions from private verification clues WITHOUT exposing the answers.
 * - Compares claimant responses against private clues, returning an AI confidence score
 *   while NEVER automatically confirming ownership solely based on AI confidence.
 */
export async function generateVerificationQuestions(
  input: VerificationAgentGenerateInput
): Promise<VerificationAgentGenerateOutput> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.includes("your-gemini-api-key")) {
    return {
      questions: [
        {
          question_text: `Describe a specific non-public detail, sticker, engraving, or internal item inside "${input.foundItem.item_name}" that wasn't mentioned in the public listing.`,
          source: "reporter_private",
        },
        {
          question_text: `Approximately what time and exact spot around "${input.lostItem.location}" did you last have this item?`,
          source: "ai_generated",
        },
      ],
      usedGemini: false,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `You are a campus Lost & Found Verification Agent.
Based on the private verification clue below, generate 2 concise ownership verification questions for a claimant.
CRITICAL SECURITY RULE: NEVER reveal, hint at, or leak the private clue or expected answer in the question text itself!

Item: ${input.foundItem.item_name} (${input.foundItem.category})
Private Verification Clue (DO NOT REVEAL): "${input.privateClue}"`;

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
              questions: {
                type: "array",
                items: { type: "string" },
              },
            },
            required: ["questions"],
          },
        },
      }),
      8000
    );

    const parsed = JSON.parse(response.output_text || "{}") as {
      questions?: string[];
    };

    const qs = (parsed.questions || []).slice(0, 3).map((q) => ({
      question_text: q,
      source: "ai_generated" as const,
    }));

    if (qs.length > 0) {
      return { questions: qs, usedGemini: true };
    }
  } catch {
    // Fallback below
  }

  return {
    questions: [
      {
        question_text: `What unique identifying mark, contents, or personal detail is present on or inside "${input.foundItem.item_name}" (${input.foundItem.category})?`,
        source: "reporter_private",
      },
    ],
    usedGemini: false,
  };
}

export async function evaluateVerificationResponses(
  input: VerificationAgentEvaluateInput
): Promise<VerificationAgentEvaluateOutput> {
  const apiKey = process.env.GEMINI_API_KEY;
  const combinedAnswers = input.questionsAndAnswers
    .map((qa) => `Q: ${qa.questionText}\nA: ${qa.answer}`)
    .join("\n\n");

  if (!apiKey || apiKey.includes("your-gemini-api-key")) {
    const clueTokens = new Set(
      input.privateClue
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2)
    );
    const answerTokens = new Set(
      combinedAnswers
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2)
    );

    let overlap = 0;
    for (const t of clueTokens) {
      if (answerTokens.has(t)) overlap++;
    }
    const confidence =
      clueTokens.size > 0
        ? Math.min(95, Math.round((overlap / clueTokens.size) * 100))
        : 50;

    return {
      aiConfidence: confidence,
      aiAssessment: `Keyword overlap assessment (${confidence}% heuristic confidence). Human/owner confirmation is required before releasing the item.`,
      requiresHumanConfirmation: true,
      usedGemini: false,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Compare the claimant's answers against the confidential verification clue.
Return a heuristic confidence score (0-100) and a brief assessment for the finder/moderator.
NEVER expose the exact confidential clue verbatim in the assessment if the claimant failed.
Remember: Final ownership confirmation is always performed by a human, never automatically by AI.

Confidential Clue: "${input.privateClue}"

Claimant Responses:
${combinedAnswers}`;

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
              aiConfidence: { type: "integer" },
              aiAssessment: { type: "string" },
            },
            required: ["aiConfidence", "aiAssessment"],
          },
        },
      }),
      8000
    );

    const parsed = JSON.parse(response.output_text || "{}") as {
      aiConfidence?: number;
      aiAssessment?: string;
    };

    return {
      aiConfidence: Math.max(0, Math.min(100, parsed.aiConfidence ?? 50)),
      aiAssessment:
        parsed.aiAssessment ||
        "AI review completed. Pending human/finder confirmation.",
      requiresHumanConfirmation: true,
      usedGemini: true,
    };
  } catch {
    return {
      aiConfidence: 50,
      aiAssessment:
        "AI evaluation fallback: pending manual review by the item finder/owner.",
      requiresHumanConfirmation: true,
      usedGemini: false,
    };
  }
}
