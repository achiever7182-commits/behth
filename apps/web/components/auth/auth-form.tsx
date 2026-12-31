"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft, CheckCircle2, Compass, Info, LogIn } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const { dict, locale, supabaseReady, enterDemoMode } = useApp();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotMode, setForgotMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const googleEnabled = process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH === "true" && supabaseReady;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(dict.auth.configMissingDescription);
      return;
    }

    setLoading(true);
    try {
      if (forgotMode) {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/account`,
        });
        if (resetError) {
          setError(resetError.message);
        } else {
          setSuccess("Password recovery link sent. Please check your email inbox.");
        }
      } else if (mode === "signup") {
        const { error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              display_name: displayName.trim() || undefined,
              preferred_language: locale,
            },
          },
        });
        if (signUpError) {
          setError(signUpError.message);
        } else {
          setSuccess(dict.auth.signupSuccess);
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) {
          setError(signInError.message);
        } else {
          const params = new URLSearchParams(window.location.search);
          const nextPath = params.get("next");
          const safeNext = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
          router.push(safeNext);
          router.refresh();
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase || !googleEnabled) {
      setError(dict.auth.googleUnavailable);
      return;
    }

    setLoading(true);
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/account`,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = () => {
    enterDemoMode();
    const params = new URLSearchParams(window.location.search);
    const nextPath = params.get("next");
    const safeNext = nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
    router.push(safeNext);
    router.refresh();
  };

  const isLogin = mode === "login";

  return (
    <div className="mx-auto max-w-5xl py-6 sm:py-10">
      <div className="grid overflow-hidden rounded-3xl border border-border bg-card shadow-editorial lg:grid-cols-12 dark:shadow-editorial-dark">
        {/* Spiritual Sanctuary Panel — Quran 13:28 */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#103D32] via-[#145A43] to-[#0B261D] p-7 text-[#FAF8F1] sm:p-10 lg:col-span-5">
          <div
            className="geometric-pattern pointer-events-none absolute inset-0 opacity-30"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -end-16 -top-16 h-56 w-56 rounded-full bg-[#B89552]/20 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-[#D7BA7D]">
            <span className="h-1.5 w-1.5 rotate-45 bg-[#D7BA7D]" aria-hidden="true" />
            <span>{dict.brand.name}</span>
          </div>

          <div className="relative z-10 my-8 space-y-5 lg:my-12">
            <p
              dir="rtl"
              lang="ar"
              className="quran-script text-2xl font-normal leading-[2.1] text-[#FAF8F1] sm:text-3xl"
            >
              أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ
            </p>
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px w-10 bg-[#D7BA7D]/60" />
              <span className="h-1.5 w-1.5 rotate-45 bg-[#D7BA7D]" />
            </div>
            <p className="text-base leading-relaxed text-[#FAF8F1]/90">
              &ldquo;Unquestionably, by the remembrance of Allah hearts find peace.&rdquo;
            </p>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#D7BA7D]">
              Quran 13:28
            </p>
          </div>

          <p className="relative z-10 text-xs leading-relaxed text-[#FAF8F1]/70">
            {dict.brand.tagline}
          </p>
        </div>

        {/* Authentication Form Panel */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-brand text-gold">
            <LogIn className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-foreground">
            {isLogin ? dict.auth.loginTitle : dict.auth.signupTitle}
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {isLogin ? dict.auth.loginSubtitle : dict.auth.signupSubtitle}
          </p>

        {!supabaseReady && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-gold/40 bg-gold/10 p-3.5 text-xs text-foreground">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <div>
              <p className="font-semibold">{dict.auth.configMissingTitle}</p>
              <p className="mt-0.5 text-muted-foreground">{dict.auth.configMissingDescription}</p>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-300/60 bg-red-500/10 p-3.5 text-xs text-red-700 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-brand/30 bg-emerald-brand/10 p-3.5 text-xs text-emerald-brand dark:border-gold/30 dark:bg-gold/10 dark:text-gold"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {!isLogin && (
            <div className="space-y-1.5">
              <label htmlFor="displayName" className="block text-xs font-medium text-foreground">
                {dict.auth.displayNameLabel}
              </label>
              <Input
                id="displayName"
                name="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={dict.auth.displayNamePlaceholder}
                autoComplete="name"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-xs font-medium text-foreground">
              {dict.auth.emailLabel}
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={dict.auth.emailPlaceholder}
              autoComplete="email"
            />
          </div>

          {!forgotMode && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-medium text-foreground">
                  {dict.auth.passwordLabel}
                </label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setError(null);
                      setSuccess(null);
                    }}
                    className="text-xs font-medium text-emerald-brand hover:underline dark:text-gold"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <Input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={dict.auth.passwordPlaceholder}
                autoComplete={isLogin ? "current-password" : "new-password"}
              />
            </div>
          )}

          <Button type="submit" disabled={loading || !supabaseReady} className="w-full">
            {loading
              ? dict.auth.loadingButton
              : forgotMode
                ? "Send Recovery Link"
                : isLogin
                  ? dict.auth.loginButton
                  : dict.auth.signupButton}
          </Button>

          {forgotMode && (
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError(null);
                setSuccess(null);
              }}
              className="block w-full text-center text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Back to Sign In
            </button>
          )}
        </form>

        <div className="mt-4 space-y-3">
          <Button
            type="button"
            variant="outline"
            disabled={loading || !googleEnabled}
            onClick={() => void handleGoogleLogin()}
            className="w-full"
          >
            {dict.auth.googleButton}
          </Button>
          {!googleEnabled && (
            <p className="text-center text-[11px] text-muted-foreground">
              {dict.auth.googleUnavailable}
            </p>
          )}

          {/* 1-Click Demo Access */}
          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-card px-2.5 text-muted-foreground">Or explore immediately</span>
            </div>
          </div>

          <Button
            type="button"
            variant="gold"
            onClick={handleDemoAccess}
            className="w-full"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>1-Click Demo (Open Without Sign In)</span>
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <Link
            href="/intro"
            className="inline-flex items-center gap-1 hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Replay Intro</span>
          </Link>
          <p>
            {isLogin ? dict.auth.noAccount : dict.auth.haveAccount}{" "}
            <Link
              href={isLogin ? "/signup" : "/login"}
              className="font-semibold text-emerald-brand hover:underline dark:text-gold"
            >
              {isLogin ? dict.auth.goToSignup : dict.auth.goToLogin}
            </Link>
          </p>
        </div>
        </div>
      </div>
    </div>
  );
}
