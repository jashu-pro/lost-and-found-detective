import type { NotificationAgentInput } from "./types";
import type { NotificationRecord } from "@/types";

/**
 * 5. NOTIFICATION AGENT
 * Constructs structured notification payloads when potential matches are
 * discovered or verification/recovery statuses change.
 */
export function buildNotificationRecord(
  input: NotificationAgentInput
): Omit<NotificationRecord, "id" | "created_at"> {
  return {
    user_id: input.userId,
    match_id: input.matchId,
    type: input.type,
    title: input.title,
    message: input.message,
    is_read: false,
  };
}
