"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  LogIn,
  AlertCircle,
  Loader2,
  Compass,
  Sparkles,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
} from "@/components/ui/primitives";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

export default function AuthPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();

  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (supabase && configured) {
      supabase.auth.getUser().then(({ data }) => {
        if (data.user) {
          router.replace("/");
        }
      });
    } else if (
      typeof window !== "undefined" &&
      window.localStorage.getItem("laf_demo_user")
    ) {
      router.replace("/");
    }
  }, [configured, router]);

  const signInDemoUser = (demoEmail: string) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem("laf_demo_user", demoEmail);
      window.dispatchEvent(new Event("laf-auth-change"));
    }
    router.push("/");
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    if (!configured) {
      signInDemoUser(email.trim() || "alex@university.edu");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase client unavailable.");
      return;
    }

    setLoading(true);
    try {
      if (authMode === "signup") {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
          },
        });
        if (signUpErr) throw signUpErr;
        if (data.session) {
          router.push("/");
          router.refresh();
          return;
        }
        setInfoMsg(
          "Account created! Check your email to confirm your address, then sign in."
        );
        setAuthMode("signin");
      } else {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
        router.push("/");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md space-y-6">
      <div className="flex flex-col items-center text-center">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
          <Compass className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[#0F172A]">
          The Lost &amp; Found Detective
        </h1>
        <p className="mt-1 text-xs font-medium text-violet-600">
          AI Campus Recovery Platform
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="mb-2 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setAuthMode("signin");
                setError(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                authMode === "signin"
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-slate-600 hover:text-[#0F172A]"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode("signup");
                setError(null);
                setInfoMsg(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold cursor-pointer ${
                authMode === "signup"
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-slate-600 hover:text-[#0F172A]"
              }`}
            >
              Create Account
            </button>
          </div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <LogIn className="h-5 w-5 text-blue-600" />
            {authMode === "signup" ? "Create Campus Account" : "Campus Sign In"}
          </CardTitle>
          <p className="text-sm text-slate-500">
            {authMode === "signup"
              ? "Register with your campus email to report items and track recoveries."
              : "Sign in to open your Dashboard, report lost or found items, and manage AI matches."}
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {!configured && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-800">
              <strong>Demo Mode Active:</strong> Enter any campus email and
              password (or use Quick Demo Sign In below) to open the Dashboard.
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              {infoMsg}
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {authMode === "signup" && (
              <div>
                <label
                  htmlFor="auth-fullname"
                  className="mb-1 block text-xs font-medium text-slate-700"
                >
                  Full Name
                </label>
                <Input
                  id="auth-fullname"
                  name="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  required
                  minLength={2}
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Campus Email
              </label>
              <Input
                id="auth-email"
                name="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@university.edu"
                required
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1 block text-xs font-medium text-slate-700"
              >
                Password
              </label>
              <Input
                id="auth-password"
                name="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {authMode === "signup" ? "Creating account..." : "Signing in..."}
                </>
              ) : authMode === "signup" ? (
                "Create Account"
              ) : (
                "Sign In & Open Dashboard"
              )}
            </Button>
          </form>

          {!configured && (
            <Button
              type="button"
              variant="outline"
              onClick={() => signInDemoUser("alex@university.edu")}
              className="w-full"
            >
              <Sparkles className="h-4 w-4 text-violet-600" />
              Quick Demo Sign In (alex@university.edu)
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
