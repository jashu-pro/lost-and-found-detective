"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  XCircle,
  Sparkles,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Button,
  Input,
  Textarea,
  Select,
  EmptyState,
} from "@/components/ui/primitives";
import type {
  MatchRecord,
  VerificationQuestion,
  VerificationAttempt,
} from "@/types";

function VerificationContent() {
  const searchParams = useSearchParams();
  const initialMatchId = searchParams.get("matchId") || "";

  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [selectedMatchId, setSelectedMatchId] = useState(initialMatchId);
  const [questions, setQuestions] = useState<VerificationQuestion[]>([]);
  const [attempts, setAttempts] = useState<VerificationAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  const [claimantName, setClaimantName] = useState("");
  const [claimantEmail, setClaimantEmail] = useState("");
  const [answersMap, setAnswersMap] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [updatingDecision, setUpdatingDecision] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadData = async (matchId?: string) => {
    setLoading(true);
    try {
      const qs = matchId ? `?matchId=${encodeURIComponent(matchId)}` : "";
      const res = await fetch(`/api/verification${qs}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load verification");
      setMatches(json.matches || []);
      setQuestions(json.questions || []);
      setAttempts(json.attempts || []);
      if (!matchId && json.matches?.[0]?.id) {
        setSelectedMatchId(json.matches[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load verification data"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const qs = selectedMatchId
      ? `?matchId=${encodeURIComponent(selectedMatchId)}`
      : "";
    fetch(`/api/verification${qs}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load verification");
        if (!active) return;
        setMatches(json.matches || []);
        setQuestions(json.questions || []);
        setAttempts(json.attempts || []);
        if (!selectedMatchId && json.matches?.[0]?.id) {
          setSelectedMatchId(json.matches[0].id);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Could not load verification data"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedMatchId]);

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!selectedMatchId) {
      setError("Please select a match first.");
      return;
    }

    const answerPayload = questions.map((q) => ({
      questionId: q.id,
      questionText: q.question_text,
      answer: answersMap[q.id] || "",
    }));

    if (answerPayload.some((a) => !a.answer.trim())) {
      setError("Please answer all verification questions.");
      return;
    }

    setSubmitting(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch("/api/verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          matchId: selectedMatchId,
          claimantName,
          claimantEmail,
          answers: answerPayload,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Submission failed");
      if (json.attempt) {
        setAttempts((prev) => [json.attempt, ...prev]);
      }
      setSuccessMsg(
        "Verification answers submitted! Our Verification Agent assessed your responses, and final confirmation awaits the finder/moderator."
      );
      setAnswersMap({});
      await loadData(selectedMatchId);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("Verification evaluation timed out. Please refresh to check if your claim was saved.");
      } else {
        setError(err instanceof Error ? err.message : "Failed to submit claim");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setSubmitting(false);
    }
  };

  const handleDecision = async (
    attemptId: string,
    decision: "confirmed" | "rejected" | "recovered"
  ) => {
    setUpdatingDecision(attemptId);
    setError(null);
    try {
      const res = await fetch("/api/verification", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          attemptId,
          matchId: selectedMatchId,
          decision,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to update status");
      await loadData(selectedMatchId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Decision failed");
    } finally {
      setUpdatingDecision(null);
    }
  };

  const activeMatch = matches.find((m) => m.id === selectedMatchId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600">
            <ShieldCheck className="h-3.5 w-3.5" />
            Secure Ownership Verification
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
            Ownership Verification
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Claimants answer questions derived from confidential details not
            shown publicly. AI assists with scoring, but human confirmation is
            always required.
          </p>
        </div>

        {matches.length > 0 && (
          <div className="w-full sm:w-72">
            <Select
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(e.target.value)}
            >
              {matches.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.overall_score}% — {m.lost_item?.item_name || m.lost_item_id}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {activeMatch &&
        (activeMatch.verification_status === "confirmed" ||
          activeMatch.status === "verified" ||
          activeMatch.status === "recovered") && (
          <div className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Safe Campus Handoff Ready
              </div>
              <p className="text-xs text-emerald-800">
                Ownership is confirmed. Share this handoff code at the Campus Lost
                &amp; Found Desk or during in-person pickup to complete recovery.
              </p>
            </div>
            <div className="shrink-0 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700">
                Handoff Code
              </p>
              <p className="font-mono text-base font-bold tracking-wider text-emerald-900">
                LAF-{activeMatch.id.slice(0, 6).toUpperCase()}
              </p>
            </div>
          </div>
        )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      ) : !activeMatch ? (
        <EmptyState
          icon={<ShieldCheck className="h-5 w-5" />}
          title="No matches ready for verification"
          description="Once a potential match is discovered on the AI Matches page, you can verify ownership here."
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Claimant Questionnaire */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-4 w-4 shrink-0 text-violet-600" />
                  Claimant Verification Questions
                </CardTitle>
                <Badge variant="violet" className="shrink-0 whitespace-nowrap">
                  Confidential Answers
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {questions.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No verification questions generated for this match yet.
                </p>
              ) : (
                <form onSubmit={handleSubmitClaim} className="space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="claimant-name"
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        Your Name *
                      </label>
                      <Input
                        id="claimant-name"
                        name="claimantName"
                        value={claimantName}
                        onChange={(e) => setClaimantName(e.target.value)}
                        placeholder="Jordan Lee"
                        required
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="claimant-email"
                        className="mb-1 block text-xs font-medium text-slate-700"
                      >
                        Campus Email *
                      </label>
                      <Input
                        id="claimant-email"
                        name="claimantEmail"
                        type="email"
                        value={claimantEmail}
                        onChange={(e) => setClaimantEmail(e.target.value)}
                        placeholder="jordan@university.edu"
                        required
                      />
                    </div>
                  </div>

                  {questions.map((q, idx) => (
                    <div key={q.id} className="space-y-1.5">
                      <label
                        htmlFor={`question-${q.id}`}
                        className="block text-sm font-medium text-[#0F172A]"
                      >
                        {idx + 1}. {q.question_text}
                      </label>
                      <Textarea
                        id={`question-${q.id}`}
                        name={`question-${q.id}`}
                        rows={2}
                        value={answersMap[q.id] || ""}
                        onChange={(e) =>
                          setAnswersMap((prev) => ({
                            ...prev,
                            [q.id]: e.target.value,
                          }))
                        }
                        placeholder="Enter specific details only the owner would know..."
                        required
                      />
                    </div>
                  ))}

                  <Button
                    type="submit"
                    disabled={submitting}
                    className="w-full"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Evaluating Responses...
                      </>
                    ) : (
                      "Submit Verification Claim"
                    )}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Finder / Moderator Human Review Panel */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 shrink-0 text-blue-600" />
                  Verification Attempts &amp; Human Review
                </CardTitle>
                <Badge variant="blue" className="shrink-0 whitespace-nowrap">
                  Human-in-the-Loop
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {attempts.length === 0 ? (
                <EmptyState
                  icon={<ShieldCheck className="h-5 w-5" />}
                  title="No verification attempts yet"
                  description="Submitted claimant responses will appear here with AI confidence assessments for final finder confirmation."
                />
              ) : (
                attempts.map((a) => (
                  <div
                    key={a.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F172A]">
                        {a.claimant_name || "Campus Claimant"}
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge variant="violet">
                          AI Confidence: {a.ai_confidence}%
                        </Badge>
                        <Badge
                          variant={
                            a.status === "confirmed"
                              ? "success"
                              : a.status === "rejected"
                              ? "danger"
                              : "warning"
                          }
                        >
                          {a.status.replace(/_/g, " ")}
                        </Badge>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600">{a.ai_assessment}</p>

                    <div className="space-y-2 rounded-lg bg-white p-3 border border-slate-100">
                      {a.answers.map((ans, i) => (
                        <div key={i} className="text-xs">
                          <p className="font-medium text-slate-500">
                            {ans.question_text}
                          </p>
                          <p className="mt-0.5 text-[#0F172A]">{ans.answer}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        variant="primary"
                        className="text-xs px-3 py-1.5"
                        disabled={updatingDecision === a.id}
                        onClick={() => handleDecision(a.id, "confirmed")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Confirm Ownership
                      </Button>
                      <Button
                        variant="violet"
                        className="text-xs px-3 py-1.5"
                        disabled={updatingDecision === a.id}
                        onClick={() => handleDecision(a.id, "recovered")}
                      >
                        Mark Recovered
                      </Button>
                      <Button
                        variant="outline"
                        className="text-xs px-3 py-1.5 text-rose-600"
                        disabled={updatingDecision === a.id}
                        onClick={() => handleDecision(a.id, "rejected")}
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function VerificationPage() {
  return (
    <Suspense
      fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />}
    >
      <VerificationContent />
    </Suspense>
  );
}
