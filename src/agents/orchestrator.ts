import { runSearchAgent } from "./search-agent";
import { runMatchingAgent } from "./matching-agent";
import { generateVerificationQuestions } from "./verification-agent";
import { buildNotificationRecord } from "./notification-agent";
import type {
  PublicItem,
  MatchRecord,
  AgentLogRecord,
  NotificationRecord,
  VerificationQuestion,
} from "@/types";

export interface OrchestratorMatchResult {
  matches: MatchRecord[];
  questions: VerificationQuestion[];
  notifications: Array<Omit<NotificationRecord, "id" | "created_at">>;
  logs: Array<Omit<AgentLogRecord, "id" | "created_at">>;
}

/**
 * CENTRAL ORCHESTRATION SERVICE
 * Coordinates the 5 logical agents (Search -> Image Analysis -> Matching ->
 * Verification -> Notification) through a shared workflow.
 */
export async function orchestrateMatchingWorkflow(params: {
  lostItems: PublicItem[];
  foundItems: PublicItem[];
  existingMatchPairs: Set<string>;
  privateCluesByItemId: Record<string, string>;
  minScoreThreshold?: number;
}): Promise<OrchestratorMatchResult> {
  const workflowId = `wf_${Date.now()}`;
  const threshold = params.minScoreThreshold ?? 55;
  const logs: Array<Omit<AgentLogRecord, "id" | "created_at">> = [];
  const newMatches: MatchRecord[] = [];
  const newQuestions: VerificationQuestion[] = [];
  const newNotifications: Array<Omit<NotificationRecord, "id" | "created_at">> =
    [];

  const t0 = Date.now();

  for (const lostItem of params.lostItems) {
    if (lostItem.status === "recovered" || lostItem.status === "closed") {
      continue;
    }

    // Step 1: Search Agent
    const sStart = Date.now();
    const searchOut = runSearchAgent({
      targetItem: lostItem,
      candidates: params.foundItems,
    });
    logs.push({
      workflow_id: workflowId,
      agent_name: "search_agent",
      status: "completed",
      summary: `Filtered ${searchOut.filteredCandidates.length} found candidates for "${lostItem.item_name}".`,
      duration_ms: Date.now() - sStart,
    });

    for (const foundItem of searchOut.filteredCandidates) {
      const pairKey = `${lostItem.id}::${foundItem.id}`;
      if (params.existingMatchPairs.has(pairKey)) continue;

      // Step 2 & 3: Matching Agent (incorporates Image Analysis metadata + 5 heuristic weights)
      const mStart = Date.now();
      const matchOut = await runMatchingAgent({ lostItem, foundItem });
      logs.push({
        workflow_id: workflowId,
        agent_name: "matching_agent",
        status: "completed",
        summary: `Scored "${lostItem.item_name}" vs "${foundItem.item_name}": ${matchOut.scoreBreakdown.weightedTotal}% heuristic.`,
        duration_ms: Date.now() - mStart,
      });

      if (matchOut.scoreBreakdown.weightedTotal >= threshold) {
        const matchId = crypto.randomUUID();
        const now = new Date().toISOString();

        const matchRecord: MatchRecord = {
          id: matchId,
          lost_item_id: lostItem.id,
          found_item_id: foundItem.id,
          overall_score: matchOut.scoreBreakdown.weightedTotal,
          image_score: matchOut.scoreBreakdown.imageSimilarity,
          description_score: matchOut.scoreBreakdown.descriptionSimilarity,
          category_score: matchOut.scoreBreakdown.categorySimilarity,
          location_score: matchOut.scoreBreakdown.locationRelevance,
          time_score: matchOut.scoreBreakdown.dateTimeRelevance,
          explanation: matchOut.explanation,
          image_evidence: matchOut.imageEvidence,
          status: "verification_requested",
          verification_status: "pending",
          created_at: now,
          updated_at: now,
          lost_item: lostItem,
          found_item: foundItem,
        };
        newMatches.push(matchRecord);
        params.existingMatchPairs.add(pairKey);

        // Step 4: Verification Agent (generate private questions)
        const vStart = Date.now();
        const privateClue =
          params.privateCluesByItemId[foundItem.id] ||
          params.privateCluesByItemId[lostItem.id] ||
          foundItem.description;

        const verifOut = await generateVerificationQuestions({
          matchId,
          lostItem,
          foundItem,
          privateClue,
        });

        for (const q of verifOut.questions) {
          newQuestions.push({
            id: crypto.randomUUID(),
            match_id: matchId,
            question_text: q.question_text,
            source: q.source,
            created_at: now,
          });
        }
        logs.push({
          workflow_id: workflowId,
          agent_name: "verification_agent",
          status: "completed",
          summary: `Generated ${verifOut.questions.length} ownership verification questions for match ${matchId}.`,
          duration_ms: Date.now() - vStart,
        });

        // Step 5: Notification Agent
        newNotifications.push(
          buildNotificationRecord({
            userId: lostItem.user_id,
            matchId,
            type: "potential_match",
            title: `Potential AI Match Discovered (${matchRecord.overall_score}% heuristic)`,
            message: `"${lostItem.item_name}" may match "${foundItem.item_name}" at ${foundItem.location}. Complete ownership verification to proceed.`,
          })
        );
        logs.push({
          workflow_id: workflowId,
          agent_name: "notification_agent",
          status: "completed",
          summary: `Queued potential_match notification for match ${matchId}.`,
          duration_ms: 1,
        });
      }
    }
  }

  logs.push({
    workflow_id: workflowId,
    agent_name: "orchestrator",
    status: "completed",
    summary: `Workflow finished: ${newMatches.length} new matches discovered.`,
    duration_ms: Date.now() - t0,
  });

  return {
    matches: newMatches,
    questions: newQuestions,
    notifications: newNotifications,
    logs,
  };
}
