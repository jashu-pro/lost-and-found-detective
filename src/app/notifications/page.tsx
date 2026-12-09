"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Check,
  PackageCheck,
} from "lucide-react";
import {
  Card,
  CardContent,
  Badge,
  Button,
  EmptyState,
} from "@/components/ui/primitives";
import { formatRelativeDate } from "@/lib/utils";
import type { NotificationRecord } from "@/types";

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      const json = await res.json();
      setNotifications(json.notifications || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const markRead = async (id: string) => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const iconForType = (type: NotificationRecord["type"]) => {
    switch (type) {
      case "potential_match":
        return <Sparkles className="h-5 w-5 text-violet-600" />;
      case "verification_request":
        return <ShieldCheck className="h-5 w-5 text-blue-600" />;
      case "match_confirmed":
        return <CheckCircle2 className="h-5 w-5 text-emerald-600" />;
      case "recovery_update":
        return <PackageCheck className="h-5 w-5 text-emerald-600" />;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-violet-600">
          <Bell className="h-3.5 w-3.5" />
          Notification Agent Feed
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F172A]">
          Notifications
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Real-time updates on potential AI matches, ownership verification
          requests, match confirmations, and item recoveries.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-slate-200/70"
            />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-5 w-5" />}
          title="You're all caught up"
          description="Notifications from the AI Detective agents will appear here."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={
                n.is_read ? "opacity-80" : "border-blue-200 bg-blue-50/20"
              }
            >
              <CardContent className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5">
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                    {iconForType(n.type)}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#0F172A]">
                        {n.title}
                      </p>
                      {!n.is_read && <Badge variant="blue">Unread</Badge>}
                      {n.is_demo && <Badge variant="demo">Demo</Badge>}
                    </div>
                    <p className="text-sm text-slate-600">{n.message}</p>
                    <p className="text-xs text-slate-400">
                      {formatRelativeDate(n.created_at)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {n.match_id && (
                    <Link href={`/verification?matchId=${n.match_id}`}>
                      <Button variant="outline" className="text-xs px-3 py-1.5">
                        View Match
                      </Button>
                    </Link>
                  )}
                  {!n.is_read && (
                    <Button
                      variant="ghost"
                      onClick={() => markRead(n.id)}
                      className="text-xs px-3 py-1.5"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Mark Read
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
