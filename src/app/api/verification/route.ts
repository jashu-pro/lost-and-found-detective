import { NextResponse } from "next/server";
import {
  getVerificationData,
  getPrivateClueForMatch,
  saveVerificationAttempt,
  updateVerificationDecision,
} from "@/lib/data-store";
import { evaluateVerificationResponses } from "@/agents/verification-agent";
import {
  verificationSubmissionSchema,
  verificationDecisionSchema,
} from "@/lib/validations";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const matchId = searchParams.get("matchId") || undefined;
    const data = await getVerificationData(matchId);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to load verification data",
      },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = verificationSubmissionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid answers" },
        { status: 400 }
      );
    }

    const privateClue = await getPrivateClueForMatch(parsed.data.matchId);
    const evaluation = await evaluateVerificationResponses({
      questionsAndAnswers: parsed.data.answers.map((a) => ({
        questionText: a.questionText,
        answer: a.answer,
      })),
      privateClue,
    });

    const attempt = await saveVerificationAttempt({
      match_id: parsed.data.matchId,
      claimant_id: null,
      claimant_name: parsed.data.claimantName,
      answers: parsed.data.answers.map((a) => ({
        question_id: a.questionId,
        question_text: a.questionText,
        answer: a.answer,
      })),
      ai_confidence: evaluation.aiConfidence,
      ai_assessment: evaluation.aiAssessment,
      status: "pending_owner_review",
    });

    return NextResponse.json({
      attempt,
      requiresHumanConfirmation: true,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Verification submission failed",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const parsed = verificationDecisionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid decision" },
        { status: 400 }
      );
    }

    await updateVerificationDecision(parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update verification";
    const isForbidden = message.startsWith("FORBIDDEN:");
    return NextResponse.json(
      {
        error: isForbidden ? message.replace(/^FORBIDDEN:\s*/, "") : message,
      },
      { status: isForbidden ? 403 : 500 }
    );
  }
}
