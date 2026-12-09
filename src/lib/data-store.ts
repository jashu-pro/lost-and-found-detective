import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  DEMO_LOST_ITEMS,
  DEMO_FOUND_ITEMS,
  DEMO_MATCHES,
  DEMO_VERIFICATION_QUESTIONS,
  DEMO_PRIVATE_ANSWERS,
  DEMO_VERIFICATION_ATTEMPTS,
  DEMO_NOTIFICATIONS,
  DEMO_AGENT_LOGS,
} from "@/lib/demo-data";
import { orchestrateMatchingWorkflow } from "@/agents/orchestrator";
import { buildNotificationRecord } from "@/agents/notification-agent";
import type {
  PublicItem,
  MatchRecord,
  VerificationQuestion,
  VerificationAttempt,
  NotificationRecord,
  AgentLogRecord,
  DashboardStats,
  ImageAnalysisResult,
} from "@/types";

// Global in-memory store for demo mode (when Supabase env vars are not yet configured)
declare global {
  var __lafStore:
    | {
        lostItems: PublicItem[];
        foundItems: PublicItem[];
        matches: MatchRecord[];
        questionsByMatch: Record<string, VerificationQuestion[]>;
        privateAnswers: Record<string, string>;
        attempts: VerificationAttempt[];
        notifications: NotificationRecord[];
        agentLogs: AgentLogRecord[];
      }
    | undefined;
}

function getDemoStore() {
  if (!globalThis.__lafStore) {
    globalThis.__lafStore = {
      lostItems: [...DEMO_LOST_ITEMS],
      foundItems: [...DEMO_FOUND_ITEMS],
      matches: [...DEMO_MATCHES],
      questionsByMatch: { ...DEMO_VERIFICATION_QUESTIONS },
      privateAnswers: { ...DEMO_PRIVATE_ANSWERS },
      attempts: [...DEMO_VERIFICATION_ATTEMPTS],
      notifications: [...DEMO_NOTIFICATIONS],
      agentLogs: [...DEMO_AGENT_LOGS],
    };
  }
  return globalThis.__lafStore;
}

function mapLostRow(row: Record<string, unknown>): PublicItem {
  return {
    id: String(row.id),
    type: "lost",
    user_id: (row.user_id as string | null) ?? null,
    item_name: String(row.item_name),
    category: String(row.category),
    description: String(row.description),
    colour: String(row.colour),
    brand: (row.brand as string | null) ?? null,
    location: String(row.location),
    event_at: String(row.lost_at),
    image_url: (row.image_url as string | null) ?? null,
    ai_analysis: (row.ai_analysis as ImageAnalysisResult | null) ?? null,
    status: row.status as PublicItem["status"],
    is_demo: false,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapFoundRow(row: Record<string, unknown>): PublicItem {
  return {
    id: String(row.id),
    type: "found",
    user_id: (row.user_id as string | null) ?? null,
    item_name: String(row.item_name),
    category: String(row.category),
    description: String(row.description),
    colour: String(row.colour),
    brand: null,
    location: String(row.location),
    event_at: String(row.found_at),
    image_url: (row.image_url as string | null) ?? null,
    ai_analysis: (row.ai_analysis as ImageAnalysisResult | null) ?? null,
    status: row.status as PublicItem["status"],
    is_demo: false,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function listLostItems(): Promise<{
  items: PublicItem[];
  mode: "supabase" | "demo";
}> {
  if (!isSupabaseServerConfigured()) {
    return { items: getDemoStore().lostItems, mode: "demo" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { items: getDemoStore().lostItems, mode: "demo" };

  const { data, error } = await supabase
    .from("lost_items")
    .select(
      "id, user_id, item_name, category, description, colour, brand, location, lost_at, image_url, ai_analysis, status, created_at, updated_at"
    )
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return { items: (data || []).map(mapLostRow), mode: "supabase" };
}

export async function listFoundItems(): Promise<{
  items: PublicItem[];
  mode: "supabase" | "demo";
}> {
  if (!isSupabaseServerConfigured()) {
    return { items: getDemoStore().foundItems, mode: "demo" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { items: getDemoStore().foundItems, mode: "demo" };

  const { data, error } = await supabase
    .from("found_items")
    .select(
      "id, user_id, item_name, category, description, colour, location, found_at, image_url, ai_analysis, status, created_at, updated_at"
    )
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return { items: (data || []).map(mapFoundRow), mode: "supabase" };
}

export async function getPublicItemById(
  type: "lost" | "found",
  id: string
): Promise<PublicItem | null> {
  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const list = type === "lost" ? store.lostItems : store.foundItems;
    return list.find((i) => i.id === id) || null;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  if (type === "lost") {
    const { data, error } = await supabase
      .from("lost_items")
      .select(
        "id, user_id, item_name, category, description, colour, brand, location, lost_at, image_url, ai_analysis, status, created_at, updated_at"
      )
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return null;
    return mapLostRow(data);
  } else {
    const { data, error } = await supabase
      .from("found_items")
      .select(
        "id, user_id, item_name, category, description, colour, location, found_at, image_url, ai_analysis, status, created_at, updated_at"
      )
      .eq("id", id)
      .maybeSingle();
    if (error || !data) return null;
    return mapFoundRow(data);
  }
}

export async function updateItemStatus(
  type: "lost" | "found",
  id: string,
  status: "open" | "closed" | "recovered"
): Promise<PublicItem> {
  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const list = type === "lost" ? store.lostItems : store.foundItems;
    const item = list.find((i) => i.id === id);
    if (!item) throw new Error("Item not found");
    item.status = status;
    item.updated_at = new Date().toISOString();
    return item;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("FORBIDDEN: Sign in required.");

  const table = type === "lost" ? "lost_items" : "found_items";
  const [{ data: existing }, { data: profile }] = await Promise.all([
    supabase.from(table).select("user_id").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
  ]);

  if (!existing) throw new Error("Item not found");
  const isMod = profile?.role === "moderator" || profile?.role === "admin";
  if (!isMod && existing.user_id !== user.id) {
    throw new Error("FORBIDDEN: Only the item reporter or a moderator can update this report.");
  }

  const cols =
    type === "lost"
      ? "id, user_id, item_name, category, description, colour, brand, location, lost_at, image_url, ai_analysis, status, created_at, updated_at"
      : "id, user_id, item_name, category, description, colour, location, found_at, image_url, ai_analysis, status, created_at, updated_at";

  const { data: updated, error } = await supabase
    .from(table)
    .update({ status })
    .eq("id", id)
    .select(cols)
    .single();

  if (error || !updated) {
    throw new Error(error?.message || "Failed to update item");
  }
  return type === "lost"
    ? mapLostRow(updated as unknown as Parameters<typeof mapLostRow>[0])
    : mapFoundRow(updated as unknown as Parameters<typeof mapFoundRow>[0]);
}

export async function deleteItemReport(
  type: "lost" | "found",
  id: string
): Promise<void> {
  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    if (type === "lost") {
      store.lostItems = store.lostItems.filter((i) => i.id !== id);
    } else {
      store.foundItems = store.foundItems.filter((i) => i.id !== id);
    }
    return;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("FORBIDDEN: Sign in required.");

  const table = type === "lost" ? "lost_items" : "found_items";
  const [{ data: existing }, { data: profile }] = await Promise.all([
    supabase.from(table).select("user_id").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
  ]);

  if (!existing) throw new Error("Item not found");
  const isMod = profile?.role === "moderator" || profile?.role === "admin";
  if (!isMod && existing.user_id !== user.id) {
    throw new Error("FORBIDDEN: Only the item reporter or a moderator can delete this report.");
  }

  const { error } = await supabase.from(table).delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function createLostItemReport(input: {
  itemName: string;
  category: string;
  description: string;
  colour: string;
  brand?: string;
  location: string;
  eventDateTime: string;
  imageUrl?: string | null;
  aiAnalysis?: ImageAnalysisResult | null;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  privateVerificationHint: string;
}): Promise<{ item: PublicItem; mode: "supabase" | "demo" }> {
  const isoEvent = new Date(input.eventDateTime).toISOString();

  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const now = new Date().toISOString();
    const id = `lost-${Date.now()}`;
    const newItem: PublicItem = {
      id,
      type: "lost",
      user_id: null,
      item_name: input.itemName,
      category: input.category,
      description: input.description,
      colour: input.colour,
      brand: input.brand || null,
      location: input.location,
      event_at: isoEvent,
      image_url: input.imageUrl || null,
      ai_analysis: input.aiAnalysis || null,
      status: "open",
      is_demo: false,
      created_at: now,
      updated_at: now,
    };
    store.lostItems.unshift(newItem);
    store.privateAnswers[id] = input.privateVerificationHint;
    await runAndPersistMatchingWorkflow();
    return { item: newItem, mode: "demo" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase client unavailable");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: inserted, error } = await supabase
    .from("lost_items")
    .insert({
      user_id: user?.id ?? null,
      item_name: input.itemName,
      category: input.category,
      description: input.description,
      colour: input.colour,
      brand: input.brand || null,
      location: input.location,
      lost_at: isoEvent,
      image_url: input.imageUrl || null,
      ai_analysis: input.aiAnalysis || null,
      status: "open",
    })
    .select(
      "id, user_id, item_name, category, description, colour, brand, location, lost_at, image_url, ai_analysis, status, created_at, updated_at"
    )
    .single();

  if (error || !inserted) {
    throw new Error(error?.message || "Failed to insert lost item");
  }

  const { error: privErr } = await supabase.from("lost_item_private").insert({
    item_id: inserted.id,
    user_id: user?.id ?? null,
    contact_name: input.contactName,
    contact_email: input.contactEmail,
    contact_phone: input.contactPhone || null,
    private_verification_hint: input.privateVerificationHint,
  });

  if (privErr) {
    throw new Error(privErr.message);
  }

  void runAndPersistMatchingWorkflow().catch(() => {});
  return { item: mapLostRow(inserted), mode: "supabase" };
}

export async function createFoundItemReport(input: {
  itemName: string;
  category: string;
  description: string;
  colour: string;
  location: string;
  eventDateTime: string;
  imageUrl?: string | null;
  aiAnalysis?: ImageAnalysisResult | null;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  privateVerificationHint: string;
}): Promise<{ item: PublicItem; mode: "supabase" | "demo" }> {
  const isoEvent = new Date(input.eventDateTime).toISOString();

  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const now = new Date().toISOString();
    const id = `found-${Date.now()}`;
    const newItem: PublicItem = {
      id,
      type: "found",
      user_id: null,
      item_name: input.itemName,
      category: input.category,
      description: input.description,
      colour: input.colour,
      brand: null,
      location: input.location,
      event_at: isoEvent,
      image_url: input.imageUrl || null,
      ai_analysis: input.aiAnalysis || null,
      status: "open",
      is_demo: false,
      created_at: now,
      updated_at: now,
    };
    store.foundItems.unshift(newItem);
    store.privateAnswers[id] = input.privateVerificationHint;
    await runAndPersistMatchingWorkflow();
    return { item: newItem, mode: "demo" };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase client unavailable");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: inserted, error } = await supabase
    .from("found_items")
    .insert({
      user_id: user?.id ?? null,
      item_name: input.itemName,
      category: input.category,
      description: input.description,
      colour: input.colour,
      location: input.location,
      found_at: isoEvent,
      image_url: input.imageUrl || null,
      ai_analysis: input.aiAnalysis || null,
      status: "open",
    })
    .select(
      "id, user_id, item_name, category, description, colour, location, found_at, image_url, ai_analysis, status, created_at, updated_at"
    )
    .single();

  if (error || !inserted) {
    throw new Error(error?.message || "Failed to insert found item");
  }

  const { error: privErr } = await supabase.from("found_item_private").insert({
    item_id: inserted.id,
    user_id: user?.id ?? null,
    contact_name: input.contactName,
    contact_email: input.contactEmail,
    contact_phone: input.contactPhone || null,
    private_verification_hint: input.privateVerificationHint,
  });

  if (privErr) {
    throw new Error(privErr.message);
  }

  void runAndPersistMatchingWorkflow().catch(() => {});
  return { item: mapFoundRow(inserted), mode: "supabase" };
}

export async function listMatches(): Promise<{
  matches: MatchRecord[];
  mode: "supabase" | "demo";
}> {
  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    return {
      matches: store.matches.map((m) => ({
        ...m,
        lost_item: store.lostItems.find((l) => l.id === m.lost_item_id),
        found_item: store.foundItems.find((f) => f.id === m.found_item_id),
      })),
      mode: "demo",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { matches: getDemoStore().matches, mode: "demo" };

  const [{ data: matchRows, error }, { items: lost }, { items: found }] =
    await Promise.all([
      supabase
        .from("matches")
        .select("*")
        .order("overall_score", { ascending: false }),
      listLostItems(),
      listFoundItems(),
    ]);

  if (error) throw new Error(error.message);

  const lostMap = new Map(lost.map((i) => [i.id, i]));
  const foundMap = new Map(found.map((i) => [i.id, i]));

  const matches: MatchRecord[] = (matchRows || []).map((row) => ({
    ...(row as MatchRecord),
    is_demo: false,
    lost_item: lostMap.get(String(row.lost_item_id)),
    found_item: foundMap.get(String(row.found_item_id)),
  }));

  return { matches, mode: "supabase" };
}

export async function runAndPersistMatchingWorkflow() {
  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const existingPairs = new Set(
      store.matches.map((m) => `${m.lost_item_id}::${m.found_item_id}`)
    );
    const result = await orchestrateMatchingWorkflow({
      lostItems: store.lostItems,
      foundItems: store.foundItems,
      existingMatchPairs: existingPairs,
      privateCluesByItemId: store.privateAnswers,
    });

    store.matches.unshift(...result.matches);
    for (const q of result.questions) {
      if (!store.questionsByMatch[q.match_id]) {
        store.questionsByMatch[q.match_id] = [];
      }
      store.questionsByMatch[q.match_id].push(q);
    }
    for (const n of result.notifications) {
      store.notifications.unshift({
        ...n,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        created_at: new Date().toISOString(),
      });
    }
    for (const log of result.logs) {
      store.agentLogs.unshift({
        ...log,
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        created_at: new Date().toISOString(),
      });
    }
    return result;
  }

  const supabase = await createSupabaseServerClient();
  const admin = createSupabaseAdminClient();
  const db = admin || supabase;
  if (!db) throw new Error("Database unavailable");

  const [{ items: lostItems }, { items: foundItems }, { matches: existing }] =
    await Promise.all([listLostItems(), listFoundItems(), listMatches()]);

  const existingPairs = new Set(
    existing.map((m) => `${m.lost_item_id}::${m.found_item_id}`)
  );

  // Server-only private clues lookup (never sent to client)
  const privateClues: Record<string, string> = {};
  if (admin) {
    const [{ data: lPriv }, { data: fPriv }] = await Promise.all([
      admin.from("lost_item_private").select("item_id, private_verification_hint"),
      admin.from("found_item_private").select("item_id, private_verification_hint"),
    ]);
    for (const r of lPriv || []) {
      privateClues[String(r.item_id)] = String(r.private_verification_hint);
    }
    for (const r of fPriv || []) {
      privateClues[String(r.item_id)] = String(r.private_verification_hint);
    }
  }

  const result = await orchestrateMatchingWorkflow({
    lostItems,
    foundItems,
    existingMatchPairs: existingPairs,
    privateCluesByItemId: privateClues,
  });

  if (result.matches.length > 0) {
    await db.from("matches").insert(
      result.matches.map((m) => ({
        id: m.id,
        lost_item_id: m.lost_item_id,
        found_item_id: m.found_item_id,
        overall_score: m.overall_score,
        image_score: m.image_score,
        description_score: m.description_score,
        category_score: m.category_score,
        location_score: m.location_score,
        time_score: m.time_score,
        explanation: m.explanation,
        image_evidence: m.image_evidence,
        status: m.status,
        verification_status: m.verification_status,
      }))
    );
  }

  if (result.questions.length > 0) {
    await db.from("verification_questions").insert(
      result.questions.map((q) => ({
        id: q.id,
        match_id: q.match_id,
        question_text: q.question_text,
        source: q.source,
      }))
    );
  }

  if (result.notifications.length > 0) {
    await db.from("notifications").insert(result.notifications);
  }

  if (result.logs.length > 0) {
    await db.from("agent_logs").insert(result.logs);
  }

  return result;
}

export async function getVerificationData(matchId?: string) {
  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const targetMatchId = matchId || store.matches[0]?.id;
    const questions = targetMatchId
      ? store.questionsByMatch[targetMatchId] || []
      : [];
    const attempts = targetMatchId
      ? store.attempts.filter((a) => a.match_id === targetMatchId)
      : store.attempts;
    return {
      matches: store.matches.map((m) => ({
        ...m,
        lost_item: store.lostItems.find((l) => l.id === m.lost_item_id),
        found_item: store.foundItems.find((f) => f.id === m.found_item_id),
      })),
      questions,
      attempts,
      mode: "demo" as const,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable");

  const { matches } = await listMatches();
  const targetMatchId = matchId || matches[0]?.id;

  const [qRes, aRes] = await Promise.all([
    targetMatchId
      ? supabase
          .from("verification_questions")
          .select("id, match_id, question_text, source, created_at")
          .eq("match_id", targetMatchId)
      : Promise.resolve({ data: [], error: null }),
    targetMatchId
      ? supabase
          .from("verification_attempts")
          .select("*")
          .eq("match_id", targetMatchId)
          .order("created_at", { ascending: false })
      : supabase
          .from("verification_attempts")
          .select("*")
          .order("created_at", { ascending: false }),
  ]);

  return {
    matches,
    questions: (qRes.data || []) as VerificationQuestion[],
    attempts: (aRes.data || []) as VerificationAttempt[],
    mode: "supabase" as const,
  };
}

export async function getPrivateClueForMatch(matchId: string): Promise<string> {
  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const match = store.matches.find((m) => m.id === matchId);
    if (!match) return "";
    return (
      store.privateAnswers[match.found_item_id] ||
      store.privateAnswers[match.lost_item_id] ||
      ""
    );
  }

  const admin = createSupabaseAdminClient();
  const supabase = await createSupabaseServerClient();
  const db = admin || supabase;
  if (!db) return "";

  const { data: match } = await db
    .from("matches")
    .select("lost_item_id, found_item_id")
    .eq("id", matchId)
    .maybeSingle();

  if (!match) return "";

  const { data: fPriv } = await db
    .from("found_item_private")
    .select("private_verification_hint")
    .eq("item_id", match.found_item_id)
    .maybeSingle();

  if (fPriv?.private_verification_hint) {
    return String(fPriv.private_verification_hint);
  }

  const { data: lPriv } = await db
    .from("lost_item_private")
    .select("private_verification_hint")
    .eq("item_id", match.lost_item_id)
    .maybeSingle();

  return String(lPriv?.private_verification_hint || "");
}

export async function saveVerificationAttempt(attempt: Omit<VerificationAttempt, "id" | "created_at">) {
  const now = new Date().toISOString();
  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const record: VerificationAttempt = {
      ...attempt,
      id: `attempt-${Date.now()}`,
      created_at: now,
    };
    store.attempts.unshift(record);
    const match = store.matches.find((m) => m.id === attempt.match_id);
    if (match) {
      match.verification_status = "ai_reviewed_needs_human";
    }
    store.notifications.unshift({
      ...buildNotificationRecord({
        userId: null,
        matchId: attempt.match_id,
        type: "verification_request",
        title: "Ownership Claim Submitted for Human Review",
        message: `${attempt.claimant_name || "A claimant"} submitted verification answers (AI heuristic confidence: ${attempt.ai_confidence}%). Finder confirmation required.`,
      }),
      id: `notif-${Date.now()}`,
      created_at: now,
    });
    return record;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data, error } = await supabase
    .from("verification_attempts")
    .insert({
      match_id: attempt.match_id,
      claimant_id: attempt.claimant_id ?? user?.id ?? null,
      claimant_name: attempt.claimant_name,
      answers: attempt.answers,
      ai_confidence: attempt.ai_confidence,
      ai_assessment: attempt.ai_assessment,
      status: attempt.status,
    })
    .select("*")
    .single();

  if (error) throw new Error(error.message);

  await supabase
    .from("matches")
    .update({ verification_status: "ai_reviewed_needs_human" })
    .eq("id", attempt.match_id);

  await supabase.from("notifications").insert(
    buildNotificationRecord({
      userId: null,
      matchId: attempt.match_id,
      type: "verification_request",
      title: "Ownership Claim Submitted for Human Review",
      message: `${attempt.claimant_name || "A claimant"} submitted verification answers (AI confidence: ${attempt.ai_confidence}%).`,
    })
  );

  return data as VerificationAttempt;
}

export async function updateVerificationDecision(params: {
  attemptId: string;
  matchId: string;
  decision: "confirmed" | "rejected" | "recovered";
}) {
  const now = new Date().toISOString();
  const isRecovered = params.decision === "recovered";
  const matchStatus = isRecovered
    ? "recovered"
    : params.decision === "confirmed"
    ? "verified"
    : "rejected";
  const verifStatus =
    params.decision === "rejected" ? "rejected" : "confirmed";

  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const attempt = store.attempts.find((a) => a.id === params.attemptId);
    if (attempt) {
      attempt.status = params.decision === "rejected" ? "rejected" : "confirmed";
    }
    const match = store.matches.find((m) => m.id === params.matchId);
    if (match) {
      match.status = matchStatus;
      match.verification_status = verifStatus;
      if (isRecovered) {
        const lost = store.lostItems.find((l) => l.id === match.lost_item_id);
        const found = store.foundItems.find((f) => f.id === match.found_item_id);
        if (lost) lost.status = "recovered";
        if (found) found.status = "recovered";
      }
    }
    store.notifications.unshift({
      ...buildNotificationRecord({
        userId: null,
        matchId: params.matchId,
        type: isRecovered ? "recovery_update" : "match_confirmed",
        title: isRecovered
          ? "Item Marked as Successfully Recovered"
          : params.decision === "confirmed"
          ? "Ownership Confirmed by Finder"
          : "Ownership Claim Rejected",
        message: isRecovered
          ? `Match ${params.matchId} has been marked as recovered and closed.`
          : `Verification for match ${params.matchId} was ${params.decision}.`,
      }),
      id: `notif-${Date.now()}`,
      created_at: now,
    });
    return;
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new Error("Supabase unavailable");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("FORBIDDEN: Sign in required to confirm or reject claims.");
  }

  const [{ data: matchRow }, { data: profileRow }] = await Promise.all([
    supabase
      .from("matches")
      .select("lost_item_id, found_item_id")
      .eq("id", params.matchId)
      .single(),
    supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (!matchRow) {
    throw new Error("Match not found");
  }

  const isModerator =
    profileRow?.role === "moderator" || profileRow?.role === "admin";

  if (!isModerator) {
    const [{ data: lostRow }, { data: foundRow }] = await Promise.all([
      supabase
        .from("lost_items")
        .select("user_id")
        .eq("id", matchRow.lost_item_id)
        .maybeSingle(),
      supabase
        .from("found_items")
        .select("user_id")
        .eq("id", matchRow.found_item_id)
        .maybeSingle(),
    ]);

    const isItemParty =
      lostRow?.user_id === user.id || foundRow?.user_id === user.id;

    if (!isItemParty) {
      throw new Error(
        "FORBIDDEN: Only the item reporter, finder, or a campus moderator can confirm or reject this claim."
      );
    }
  }

  await supabase
    .from("verification_attempts")
    .update({ status: params.decision === "rejected" ? "rejected" : "confirmed" })
    .eq("id", params.attemptId);

  const { data: updatedMatch } = await supabase
    .from("matches")
    .update({ status: matchStatus, verification_status: verifStatus })
    .eq("id", params.matchId)
    .select("lost_item_id, found_item_id")
    .single();

  if (isRecovered && updatedMatch) {
    await Promise.all([
      supabase
        .from("lost_items")
        .update({ status: "recovered" })
        .eq("id", updatedMatch.lost_item_id),
      supabase
        .from("found_items")
        .update({ status: "recovered" })
        .eq("id", updatedMatch.found_item_id),
    ]);
  }

  await supabase.from("notifications").insert(
    buildNotificationRecord({
      userId: null,
      matchId: params.matchId,
      type: isRecovered ? "recovery_update" : "match_confirmed",
      title: isRecovered
        ? "Item Marked as Successfully Recovered"
        : params.decision === "confirmed"
        ? "Ownership Confirmed"
        : "Ownership Claim Rejected",
      message: `Match ${params.matchId} status updated to ${matchStatus}.`,
    })
  );
}

export async function listNotifications(): Promise<{
  notifications: NotificationRecord[];
  mode: "supabase" | "demo";
}> {
  if (!isSupabaseServerConfigured()) {
    return { notifications: getDemoStore().notifications, mode: "demo" };
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { notifications: getDemoStore().notifications, mode: "demo" };

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return {
    notifications: (data || []) as NotificationRecord[],
    mode: "supabase",
  };
}

export async function markNotificationRead(id: string) {
  if (!isSupabaseServerConfigured()) {
    const store = getDemoStore();
    const n = store.notifications.find((item) => item.id === id);
    if (n) n.is_read = true;
    return;
  }
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  await supabase.from("notifications").update({ is_read: true }).eq("id", id);
}

export async function getDashboardData(): Promise<{
  stats: DashboardStats;
  recentLost: PublicItem[];
  recentFound: PublicItem[];
  recentMatches: MatchRecord[];
  mode: "supabase" | "demo";
}> {
  const [{ items: lost, mode }, { items: found }, { matches }] =
    await Promise.all([listLostItems(), listFoundItems(), listMatches()]);

  const recoveredCount =
    lost.filter((i) => i.status === "recovered").length +
    matches.filter((m) => m.status === "recovered").length;

  return {
    stats: {
      totalLost: lost.length,
      totalFound: found.length,
      potentialMatches: matches.length,
      recoveredItems: recoveredCount,
    },
    recentLost: lost.slice(0, 4),
    recentFound: found.slice(0, 4),
    recentMatches: matches.slice(0, 4),
    mode,
  };
}
