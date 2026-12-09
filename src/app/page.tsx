"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FilePlus2,
  PackageCheck,
  Sparkles,
  CheckCircle2,
  Search,
  MapPin,
  Clock,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Button,
  EmptyState,
} from "@/components/ui/primitives";
import { formatRelativeDate } from "@/lib/utils";
import type { DashboardStats, PublicItem, MatchRecord } from "@/types";

interface DashboardPayload {
  stats: DashboardStats;
  recentLost: PublicItem[];
  recentFound: PublicItem[];
  recentMatches: MatchRecord[];
  mode: "supabase" | "demo";
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/dashboard")
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load dashboard data");
        return res.json();
      })
      .then((json) => {
        if (active) setData(json);
      })
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error ? err.message : "Could not load dashboard"
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.stats ?? {
    totalLost: 0,
    totalFound: 0,
    potentialMatches: 0,
    recoveredItems: 0,
  };

  return (
    <div className="space-y-4 sm:space-y-8">
      {/* Overview Hero Section */}
      <section className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.04),0_8px_24px_rgba(37,99,235,0.05)]">
        <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2 sm:space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="blue">
                <Sparkles className="h-3 w-3" />
                5-Agent Gemini AI Pipeline
              </Badge>
              {data?.mode === "demo" && (
                <Badge variant="demo">Demo Dataset Active</Badge>
              )}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
              Your Campus, Connected. Your Belongings, Found.
            </h1>
            <p className="text-xs leading-relaxed text-slate-600 sm:text-base">
              The Lost &amp; Found Detective analyses item photos, descriptions,
              campus locations, and timestamps to surface high-confidence
              matches and protect ownership through private AI verification.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 sm:gap-3">
            <Link href="/report-lost">
              <Button variant="primary">
                <FilePlus2 className="h-4 w-4" />
                Report Lost Item
              </Button>
            </Link>
            <Link href="/report-found">
              <Button variant="violet">
                <PackageCheck className="h-4 w-4" />
                Report Found Item
              </Button>
            </Link>
            <Link href="/items">
              <Button variant="outline">
                <Search className="h-4 w-4" />
                Browse Items
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Metrics */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        <KpiCard
          title="Total Lost Items"
          value={loading ? "—" : stats.totalLost}
          subtitle="Active & historical reports"
          icon={<FilePlus2 className="h-5 w-5 text-blue-600" />}
          accentBg="bg-blue-50"
        />
        <KpiCard
          title="Total Found Items"
          value={loading ? "—" : stats.totalFound}
          subtitle="Turned in across campus"
          icon={<PackageCheck className="h-5 w-5 text-violet-600" />}
          accentBg="bg-violet-50"
        />
        <KpiCard
          title="Potential Matches"
          value={loading ? "—" : stats.potentialMatches}
          subtitle="AI-scored candidate pairs"
          icon={<Sparkles className="h-5 w-5 text-amber-600" />}
          accentBg="bg-amber-50"
        />
        <KpiCard
          title="Successfully Recovered"
          value={loading ? "—" : stats.recoveredItems}
          subtitle="Verified & returned to owners"
          icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
          accentBg="bg-emerald-50"
        />
      </section>

      {/* Recent Lost & Found Reports */}
      <section className="grid grid-cols-1 gap-3.5 sm:gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Lost Reports</CardTitle>
            <Link
              href="/items?tab=lost"
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <ListSkeleton />
            ) : !data?.recentLost?.length ? (
              <EmptyState
                icon={<FilePlus2 className="h-5 w-5" />}
                title="No lost reports yet"
                description="When someone reports a lost item, it will appear here."
              />
            ) : (
              <div className="space-y-3">
                {data.recentLost.map((item) => (
                  <ItemRow key={item.id} item={item} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Found Reports</CardTitle>
            <Link
              href="/items?tab=found"
              className="inline-flex items-center gap-1 text-xs font-medium text-violet-600 hover:text-violet-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <ListSkeleton />
            ) : !data?.recentFound?.length ? (
              <EmptyState
                icon={<PackageCheck className="h-5 w-5" />}
                title="No found reports yet"
                description="Found items submitted by campus members appear here."
              />
            ) : (
              <div className="space-y-3">
                {data.recentFound.map((item) => (
                  <ItemRow key={item.id} item={item} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Recent AI Matches */}
      <section>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-violet-600" />
                Recent AI Matches
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500">
                Heuristic similarity scores combining visual, text, category,
                location, and time signals.
              </p>
            </div>
            <Link href="/matches">
              <Button variant="outline" className="text-xs px-3 py-1.5">
                Explore Matches
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <ListSkeleton />
            ) : !data?.recentMatches?.length ? (
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="No AI matches yet"
                description="Submit lost or found items and run the AI Detective matcher to discover candidate pairs."
                action={
                  <Link href="/matches">
                    <Button variant="violet">Go to AI Matches</Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-3">
                {data.recentMatches.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="violet">
                          {m.overall_score}% Heuristic Match
                        </Badge>
                        <Badge
                          variant={
                            m.verification_status === "confirmed"
                              ? "success"
                              : "warning"
                          }
                        >
                          <ShieldCheck className="h-3 w-3" />
                          {m.verification_status.replace(/_/g, " ")}
                        </Badge>
                        {m.is_demo && <Badge variant="demo">Demo</Badge>}
                      </div>
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {m.lost_item?.item_name || m.lost_item_id} ↔{" "}
                        {m.found_item?.item_name || m.found_item_id}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {m.explanation}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Link href={`/verification?matchId=${m.id}`}>
                        <Button variant="outline" className="text-xs px-3 py-2">
                          Verify Ownership
                        </Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function KpiCard({
  title,
  value,
  subtitle,
  icon,
  accentBg,
}: {
  title: string;
  value: number | string;
  subtitle: string;
  icon: React.ReactNode;
  accentBg: string;
}) {
  return (
    <Card className="p-3 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-medium uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-1 sm:mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A]">
            {value}
          </p>
          <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-slate-500 line-clamp-1 sm:line-clamp-none">
            {subtitle}
          </p>
        </div>
        <div
          className={`flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl ${accentBg}`}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}

function ItemRow({ item }: { item: PublicItem }) {
  return (
    <Link
      href={`/items/${item.type}/${item.id}`}
      className="flex items-center gap-2.5 sm:gap-3.5 rounded-xl border border-slate-100 bg-slate-50/50 p-2.5 sm:p-3 hover:border-slate-200 hover:bg-slate-50"
    >
      <div className="relative h-11 w-11 sm:h-14 sm:w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {item.image_url ? (
          <Image
            src={item.image_url}
            alt={item.item_name}
            fill
            className="object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-slate-400">
            No img
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-semibold text-[#0F172A]">
            {item.item_name}
          </p>
          {item.is_demo && <Badge variant="demo">Demo</Badge>}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {item.location}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatRelativeDate(item.event_at)}
          </span>
        </div>
      </div>
      <Badge
        variant={
          item.status === "recovered"
            ? "success"
            : item.status === "potential_match"
            ? "violet"
            : "default"
        }
      >
        {item.status.replace(/_/g, " ")}
      </Badge>
    </Link>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="h-18 animate-pulse rounded-xl bg-slate-100"
        />
      ))}
    </div>
  );
}
