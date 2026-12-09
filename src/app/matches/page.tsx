"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Sparkles,
  RefreshCw,
  ShieldCheck,
  MapPin,
  Clock,
  Image as ImageIcon,
  FileText,
  Tag,
  AlertCircle,
  Loader2,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardContent,
  Badge,
  Button,
  EmptyState,
} from "@/components/ui/primitives";
import { formatRelativeDate } from "@/lib/utils";
import type { MatchRecord } from "@/types";

export default function MatchesPage() {
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadMatches = async () => {
    try {
      const res = await fetch("/api/matches");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load matches");
      setMatches(json.matches || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load matches");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/matches")
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Failed to load matches");
        if (active) setMatches(json.matches || []);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load matches");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRunScan = async () => {
    setScanning(true);
    setScanMessage(null);
    setError(null);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch("/api/ai/run-matching", {
        method: "POST",
        signal: controller.signal,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Matching scan failed");
      setScanMessage(
        `Multi-agent scan complete: ${json.discoveredCount} new candidate match(es) discovered.`
      );
      await loadMatches();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError("AI match scan timed out. Please refresh to check for new matches.");
      } else {
        setError(err instanceof Error ? err.message : "Scan failed");
      }
    } finally {
      window.clearTimeout(timeoutId);
      setScanning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-600">
            <Sparkles className="h-3.5 w-3.5" />
            Multi-Agent Matching Engine
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
            AI Matches
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Heuristic scores combine visual traits (35%), description (25%),
            category (15%), location (15%), and time (10%). Scores are
            investigative aids, not proof of ownership.
          </p>
        </div>

        <Button
          variant="violet"
          onClick={handleRunScan}
          disabled={scanning}
          className="shrink-0"
        >
          {scanning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Running 5-Agent Scan...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              Run AI Match Scan
            </>
          )}
        </Button>
      </div>

      {scanMessage && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          {scanMessage}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-2xl bg-slate-200/70"
            />
          ))}
        </div>
      ) : matches.length === 0 ? (
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="No potential matches found yet"
          description="Submit lost and found reports, then click Run AI Match Scan to evaluate candidate pairs."
          action={
            <Button variant="violet" onClick={handleRunScan} disabled={scanning}>
              Run AI Match Scan
            </Button>
          }
        />
      ) : (
        <div className="space-y-3.5 sm:space-y-5">
          {matches.map((m) => (
            <Card key={m.id} className="overflow-hidden">
              <CardHeader className="border-b border-slate-100 bg-slate-50/50 pb-2.5 sm:pb-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="violet" className="text-sm px-3 py-1">
                      {m.overall_score}% Heuristic Match
                    </Badge>
                    <Badge
                      variant={
                        m.verification_status === "confirmed"
                          ? "success"
                          : m.verification_status === "rejected"
                          ? "danger"
                          : "warning"
                      }
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verification: {m.verification_status.replace(/_/g, " ")}
                    </Badge>
                    {m.is_demo && <Badge variant="demo">Demo</Badge>}
                  </div>

                  <Link href={`/verification?matchId=${m.id}`}>
                    <Button variant="primary" className="text-xs px-3.5 py-2">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Open Verification Workflow
                    </Button>
                  </Link>
                </div>
              </CardHeader>

              <CardContent className="p-3.5 space-y-3.5 sm:p-6 sm:space-y-6">
                {/* Side-by-side Lost vs Found comparison */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <ItemSidePanel
                    label="Lost Report"
                    accent="blue"
                    item={m.lost_item}
                    fallbackId={m.lost_item_id}
                  />
                  <ItemSidePanel
                    label="Found Report"
                    accent="violet"
                    item={m.found_item}
                    fallbackId={m.found_item_id}
                  />
                </div>

                {/* Heuristic Score Breakdown */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <ScorePill
                    icon={<ImageIcon className="h-3.5 w-3.5" />}
                    label="Image (35%)"
                    score={m.image_score}
                  />
                  <ScorePill
                    icon={<FileText className="h-3.5 w-3.5" />}
                    label="Description (25%)"
                    score={m.description_score}
                  />
                  <ScorePill
                    icon={<Tag className="h-3.5 w-3.5" />}
                    label="Category (15%)"
                    score={m.category_score}
                  />
                  <ScorePill
                    icon={<MapPin className="h-3.5 w-3.5" />}
                    label="Location (15%)"
                    score={m.location_score}
                  />
                  <ScorePill
                    icon={<Clock className="h-3.5 w-3.5" />}
                    label="Time (10%)"
                    score={m.time_score}
                  />
                </div>

                {/* AI Explanation & Image Evidence */}
                <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Matching Agent Explanation
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {m.explanation}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Image Similarity Evidence
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {m.image_evidence || "Evaluated via visual metadata."}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function ItemSidePanel({
  label,
  accent,
  item,
  fallbackId,
}: {
  label: string;
  accent: "blue" | "violet";
  item?: MatchRecord["lost_item"];
  fallbackId: string;
}) {
  return (
    <div className="flex gap-3.5 rounded-xl border border-slate-200 bg-white p-3.5">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-100">
        {item?.image_url ? (
          <Image
            src={item.image_url}
            alt={item.item_name}
            fill
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[11px] text-slate-400">
            No photo
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <Badge variant={accent}>{label}</Badge>
        <p className="truncate text-sm font-semibold text-[#0F172A]">
          {item?.item_name || fallbackId}
        </p>
        {item && (
          <>
            <p className="text-xs text-slate-500 truncate">
              {item.location} · {formatRelativeDate(item.event_at)}
            </p>
            <p className="text-xs text-slate-600 line-clamp-2">
              {item.description}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

function ScorePill({
  icon,
  label,
  score,
}: {
  icon: React.ReactNode;
  label: string;
  score: number;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-1 text-lg font-bold text-[#0F172A]">{score}%</p>
    </div>
  );
}
