"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Tag,
  Sparkles,
  Lock,
  Palette,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Button,
} from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/utils";
import type { PublicItem } from "@/types";

export default function ItemDetailPage() {
  const params = useParams<{ type: string; id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<PublicItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!params?.type || !params?.id) return;
    fetch(`/api/items/${params.type}/${params.id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Item not found");
        return res.json();
      })
      .then((json) => setItem(json.item))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load item")
      )
      .finally(() => setLoading(false));
  }, [params?.type, params?.id]);

  if (loading) {
    return <div className="h-80 animate-pulse rounded-2xl bg-slate-200/70" />;
  }

  if (error || !item) {
    return (
      <Card className="p-8 text-center">
        <p className="text-base font-semibold text-[#0F172A]">
          {error || "Item not found"}
        </p>
        <Link href="/items" className="mt-4 inline-block">
          <Button variant="outline">Back to Browse Items</Button>
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/items"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F172A]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Browse Items
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-1">
          <div className="relative h-72 w-full bg-slate-100">
            {item.image_url ? (
              <Image
                src={item.image_url}
                alt={item.item_name}
                fill
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-slate-400">
                No image uploaded
              </div>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={item.type === "lost" ? "blue" : "violet"}>
                {item.type === "lost" ? "Lost Report" : "Found Report"}
              </Badge>
              <Badge
                variant={item.status === "recovered" ? "success" : "default"}
              >
                {item.status.replace(/_/g, " ")}
              </Badge>
              {item.is_demo && <Badge variant="demo">Demo Record</Badge>}
            </div>
            <CardTitle className="mt-2 text-2xl">{item.item_name}</CardTitle>
          </CardHeader>

          <CardContent className="space-y-6">
            <p className="text-sm leading-relaxed text-slate-700">
              {item.description}
            </p>

            <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div className="flex items-center gap-2.5 text-sm">
                <Tag className="h-4 w-4 text-blue-600" />
                <span className="text-slate-500">Category:</span>
                <span className="font-medium text-[#0F172A]">
                  {item.category}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-sm">
                <Palette className="h-4 w-4 text-violet-600" />
                <span className="text-slate-500">Colour:</span>
                <span className="font-medium text-[#0F172A]">
                  {item.colour}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-sm">
                <MapPin className="h-4 w-4 text-blue-600" />
                <span className="text-slate-500">Location:</span>
                <span className="font-medium text-[#0F172A]">
                  {item.location}
                </span>
              </div>
              <div className="flex items-center gap-2.5 text-sm">
                <Calendar className="h-4 w-4 text-violet-600" />
                <span className="text-slate-500">
                  {item.type === "lost" ? "Lost at:" : "Found at:"}
                </span>
                <span className="font-medium text-[#0F172A]">
                  {formatDateTime(item.event_at)}
                </span>
              </div>
            </div>

            {item.ai_analysis && (
              <div className="rounded-xl border border-violet-200/80 bg-violet-50/50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                  <Sparkles className="h-4 w-4 text-violet-600" />
                  AI Visual Analysis Summary
                </div>
                <p className="text-xs text-slate-700">
                  {item.ai_analysis.summary}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {item.ai_analysis.distinguishingFeatures?.map((f) => (
                    <Badge key={f} variant="violet">
                      {f}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {actionError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                {actionError}
              </div>
            )}

            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5 text-xs text-slate-600">
                <Lock className="h-4 w-4 shrink-0 text-slate-400" />
                Private contact details &amp; verification answers are hidden
                until ownership is verified.
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {item.status !== "closed" && item.status !== "recovered" && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={actionBusy}
                    onClick={async () => {
                      setActionBusy(true);
                      setActionError(null);
                      try {
                        const res = await fetch(
                          `/api/items/${item.type}/${item.id}`,
                          {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ status: "closed" }),
                          }
                        );
                        const json = await res.json();
                        if (!res.ok)
                          throw new Error(json.error || "Failed to close report");
                        setItem(json.item);
                      } catch (err) {
                        setActionError(
                          err instanceof Error ? err.message : "Update failed"
                        );
                      } finally {
                        setActionBusy(false);
                      }
                    }}
                    className="text-xs px-3 py-2"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Close Report
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  disabled={actionBusy}
                  onClick={async () => {
                    setActionBusy(true);
                    setActionError(null);
                    try {
                      const res = await fetch(
                        `/api/items/${item.type}/${item.id}`,
                        { method: "DELETE" }
                      );
                      const json = await res.json();
                      if (!res.ok)
                        throw new Error(json.error || "Failed to delete report");
                      router.push("/items");
                    } catch (err) {
                      setActionError(
                        err instanceof Error ? err.message : "Delete failed"
                      );
                    } finally {
                      setActionBusy(false);
                    }
                  }}
                  className="text-xs px-3 py-2 text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
                <Link href="/matches">
                  <Button variant="primary" className="text-xs px-3.5 py-2">
                    Check AI Matches
                  </Button>
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
