"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Search,
  FilePlus2,
  PackageCheck,
  Sparkles,
  ShieldCheck,
  Bell,
  Menu,
  X,
  Compass,
  LogIn,
  LogOut,
  UserCircle2,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/items", label: "Browse Items", icon: Search },
  { href: "/report-lost", label: "Report Lost", icon: FilePlus2 },
  { href: "/report-found", label: "Report Found", icon: PackageCheck },
  { href: "/matches", label: "AI Matches", icon: Sparkles },
  { href: "/verification", label: "Verification", icon: ShieldCheck },
  { href: "/notifications", label: "Notifications", icon: Bell },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);

  const isAuthPage = pathname === "/auth";

  useEffect(() => {
    const syncDemoAuth = () => {
      const demoEmail =
        typeof window !== "undefined"
          ? window.localStorage.getItem("laf_demo_user")
          : null;
      setUserEmail(demoEmail);
      setAuthChecked(true);
    };

    const supabase = createSupabaseBrowserClient();
    if (supabase && isSupabaseConfigured()) {
      supabase.auth.getUser().then(({ data }) => {
        setUserEmail(data.user?.email ?? null);
        setAuthChecked(true);
      });
      const { data: sub } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          setUserEmail(session?.user?.email ?? null);
          setAuthChecked(true);
        }
      );
      return () => {
        sub.subscription.unsubscribe();
      };
    } else {
      syncDemoAuth();
      window.addEventListener("laf-auth-change", syncDemoAuth);
      return () => {
        window.removeEventListener("laf-auth-change", syncDemoAuth);
      };
    }
  }, []);

  useEffect(() => {
    if (authChecked && !userEmail && !isAuthPage) {
      router.replace("/auth");
    }
  }, [authChecked, userEmail, isAuthPage, router]);

  useEffect(() => {
    if (isAuthPage || !userEmail) return;
    fetch("/api/notifications")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.notifications) {
          const unread = data.notifications.filter(
            (n: { is_read: boolean }) => !n.is_read
          ).length;
          setUnreadCount(unread);
        }
      })
      .catch(() => {});
  }, [pathname, isAuthPage, userEmail]);

  const handleSignOut = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase && isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("laf_demo_user");
      window.dispatchEvent(new Event("laf-auth-change"));
    }
    setUserEmail(null);
    router.replace("/auth");
  };

  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col justify-center px-4 py-8">
        {children}
      </div>
    );
  }

  if (!authChecked || !userEmail) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
          Redirecting to Campus Sign In...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200/90 bg-white">
        <div className="flex h-16 items-center gap-2.5 px-6 border-b border-slate-100">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-[#0F172A]">
              Lost &amp; Found
            </p>
            <p className="text-[11px] font-medium text-violet-600">
              AI Detective
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium",
                  active
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-[#0F172A]"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      "h-4 w-4",
                      active ? "text-blue-600" : "text-slate-400"
                    )}
                  />
                  {item.label}
                </span>
                {item.href === "/notifications" && unreadCount > 0 && (
                  <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          {userEmail ? (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <UserCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                <span className="truncate text-xs font-medium text-slate-700">
                  {userEmail}
                </span>
              </div>
              <button
                onClick={handleSignOut}
                title="Sign out"
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
            >
              <LogIn className="h-4 w-4 text-blue-600" />
              Campus Sign In
            </Link>
          )}
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-14 sm:h-16 items-center justify-between border-b border-slate-200 bg-white/95 backdrop-blur px-3.5 sm:px-4 lg:hidden">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Compass className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold text-[#0F172A]">
            Lost &amp; Found Detective
          </span>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          aria-expanded={mobileOpen}
          className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-x-0 bottom-0 top-14 sm:top-16 z-40 bg-white p-4 lg:hidden overflow-y-auto overflow-x-hidden">
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-medium",
                    active
                      ? "bg-blue-50 text-blue-700"
                      : "text-slate-600 hover:bg-slate-50"
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.href === "/notifications" && unreadCount > 0 && (
                    <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                      {unreadCount}
                    </span>
                  )}
                </Link>
              );
            })}
            <div className="pt-4 border-t border-slate-100 mt-4">
              {userEmail ? (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <UserCircle2 className="h-5 w-5 shrink-0 text-blue-600" />
                    <span className="truncate text-xs font-medium text-slate-700">
                      {userEmail}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleSignOut();
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign out
                  </button>
                </div>
              ) : (
                <Link
                  href="/auth"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-[#0F172A] min-w-0"
                >
                  <LogIn className="h-4 w-4 shrink-0 text-blue-600" />
                  <span className="truncate">Campus Sign In</span>
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64">
        <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
