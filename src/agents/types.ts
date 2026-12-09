import type {
  PublicItem,
  ImageAnalysisResult,
  MatchScoreBreakdown,
  VerificationQuestion,
} from "@/types";

export interface SearchAgentInput {
  targetItem: PublicItem;
  candidates: PublicItem[];
  maxDaysWindow?: number;
}

export interface SearchAgentOutput {
  filteredCandidates: PublicItem[];
  appliedFilters: {
    categoryMatch: boolean;
    locationOrAdjacent: boolean;
    dateWindowDays: number;
  };
}

export interface ImageAnalysisAgentInput {
  imageBase64: string;
  mimeType: string;
  itemNameHint?: string;
}

export interface ImageAnalysisAgentOutput {
  analysis: ImageAnalysisResult;
  usedGemini: boolean;
}

export interface MatchingAgentInput {
  lostItem: PublicItem;
  foundItem: PublicItem;
}

export interface MatchingAgentOutput {
  scoreBreakdown: MatchScoreBreakdown;
  explanation: string;
  imageEvidence: string;
  usedGemini: boolean;
}

export interface VerificationAgentGenerateInput {
  matchId: string;
  lostItem: PublicItem;
  foundItem: PublicItem;
  privateClue: string;
}

export interface VerificationAgentGenerateOutput {
  questions: Array<Pick<VerificationQuestion, "question_text" | "source">>;
  usedGemini: boolean;
}

export interface VerificationAgentEvaluateInput {
  questionsAndAnswers: Array<{ questionText: string; answer: string }>;
  privateClue: string;
}

export interface VerificationAgentEvaluateOutput {
  aiConfidence: number; // 0-100 heuristic confidence
  aiAssessment: string;
  requiresHumanConfirmation: true; // Never auto-confirm solely on AI
  usedGemini: boolean;
}

export interface NotificationAgentInput {
  userId: string | null;
  matchId: string | null;
  type:
    | "potential_match"
    | "verification_request"
    | "match_confirmed"
    | "recovery_update";
  title: string;
  message: string;
}
