export type ItemType = "lost" | "found";

export type ItemStatus =
  | "open"
  | "potential_match"
  | "verification_pending"
  | "recovered"
  | "closed";

export type MatchStatus =
  | "pending_review"
  | "verification_requested"
  | "verified"
  | "rejected"
  | "recovered";

export type VerificationStatus =
  | "unverified"
  | "pending"
  | "ai_reviewed_needs_human"
  | "confirmed"
  | "rejected";

export type NotificationType =
  | "potential_match"
  | "verification_request"
  | "match_confirmed"
  | "recovery_update";

export interface ImageAnalysisResult {
  objectType: string;
  primaryColors: string[];
  shape: string;
  brandMarkings: string[];
  distinguishingFeatures: string[];
  condition: string;
  summary: string;
  modelUsed?: string;
}

export interface PublicItem {
  id: string;
  type: ItemType;
  user_id: string | null;
  item_name: string;
  category: string;
  description: string;
  colour: string;
  brand?: string | null;
  location: string;
  event_at: string; // lost_at or found_at ISO string
  image_url: string | null;
  ai_analysis?: ImageAnalysisResult | null;
  status: ItemStatus;
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export interface MatchScoreBreakdown {
  imageSimilarity: number; // 0-100 heuristic score (weight 35%)
  descriptionSimilarity: number; // 0-100 heuristic score (weight 25%)
  categorySimilarity: number; // 0-100 heuristic score (weight 15%)
  locationRelevance: number; // 0-100 heuristic score (weight 15%)
  dateTimeRelevance: number; // 0-100 heuristic score (weight 10%)
  weightedTotal: number; // 0-100 heuristic overall score
  isHeuristic: true;
}

export interface MatchRecord {
  id: string;
  lost_item_id: string;
  found_item_id: string;
  overall_score: number;
  image_score: number;
  description_score: number;
  category_score: number;
  location_score: number;
  time_score: number;
  explanation: string;
  image_evidence: string;
  status: MatchStatus;
  verification_status: VerificationStatus;
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
  lost_item?: PublicItem;
  found_item?: PublicItem;
}

export interface VerificationQuestion {
  id: string;
  match_id: string;
  question_text: string;
  source: "ai_generated" | "reporter_private";
  created_at: string;
}

export interface VerificationAttempt {
  id: string;
  match_id: string;
  claimant_id: string | null;
  claimant_name?: string | null;
  answers: Array<{ question_id: string; question_text: string; answer: string }>;
  ai_confidence: number;
  ai_assessment: string;
  status: "pending_owner_review" | "confirmed" | "rejected";
  created_at: string;
}

export interface NotificationRecord {
  id: string;
  user_id: string | null;
  match_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  is_demo?: boolean;
  created_at: string;
}

export interface AgentLogRecord {
  id: string;
  workflow_id: string;
  agent_name:
    | "search_agent"
    | "image_analysis_agent"
    | "matching_agent"
    | "verification_agent"
    | "notification_agent"
    | "orchestrator";
  status: "started" | "completed" | "failed";
  summary: string;
  duration_ms: number;
  created_at: string;
}

export interface DashboardStats {
  totalLost: number;
  totalFound: number;
  potentialMatches: number;
  recoveredItems: number;
}
