"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Info, LogIn } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const { dict, locale, supabaseReady } = useApp();
  const router = useRouter();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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
      if (mode === "signup") {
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
          router.push("/account");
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

  const isLogin = mode === "login";

  return (
    <div className="mx-auto max-w-md py-6">
      <Card className="p-6 sm:p-8">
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

          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-xs font-medium text-foreground">
              {dict.auth.passwordLabel}
            </label>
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

          <Button type="submit" disabled={loading || !supabaseReady} className="w-full">
            {loading
              ? dict.auth.loadingButton
              : isLogin
                ? dict.auth.loginButton
                : dict.auth.signupButton}
          </Button>
        </form>

        <div className="mt-4">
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
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              {dict.auth.googleUnavailable}
            </p>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          {isLogin ? dict.auth.noAccount : dict.auth.haveAccount}{" "}
          <Link
            href={isLogin ? "/signup" : "/login"}
            className="font-semibold text-emerald-brand hover:underline dark:text-gold"
          >
            {isLogin ? dict.auth.goToSignup : dict.auth.goToLogin}
          </Link>
        </p>
      </Card>
    </div>
  );
}
