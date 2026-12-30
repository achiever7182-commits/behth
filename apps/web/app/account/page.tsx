"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Info, LogIn, Save, User as UserIcon } from "lucide-react";
import type { SupportedLocale, ThemeMode } from "@islamic-ai/shared-types";
import { useApp } from "@/components/providers/app-providers";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { LOCALE_CONFIG, SUPPORTED_LOCALES } from "@/lib/i18n/config";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SectionHeading } from "@/components/common/section-heading";

export default function AccountPage() {
  const { user, authLoading, supabaseReady, locale, setLocale, theme, setTheme, dict } = useApp();
  const [displayName, setDisplayName] = useState("");
  const [fontSize, setFontSize] = useState<"sm" | "md" | "lg" | "xl">("md");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!user) return;
    setDisplayName((user.user_metadata?.display_name as string | undefined) ?? "");

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    supabase
      .from("user_preferences")
      .select("font_size")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (
          data?.font_size === "sm" ||
          data?.font_size === "md" ||
          data?.font_size === "lg" ||
          data?.font_size === "xl"
        ) {
          setFontSize(data.font_size);
        }
      });
  }, [user]);

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      const supabase = createSupabaseBrowserClient();
      if (supabase && user) {
        await supabase
          .from("profiles")
          .upsert({
            id: user.id,
            display_name: displayName.trim() || null,
            preferred_language: locale,
            theme,
          });
        await supabase.from("user_preferences").upsert(
          {
            user_id: user.id,
            language: locale,
            theme,
            font_size: fontSize,
          },
          { onConflict: "user_id" },
        );
      }
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };

  if (authLoading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-muted" />;
  }

  if (!supabaseReady || !user) {
    return (
      <div className="mx-auto max-w-lg space-y-6 py-6">
        <SectionHeading title={dict.auth.accountTitle} subtitle={dict.auth.accountSubtitle} />
        <Card className="p-6 sm:p-8">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-gold" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                {supabaseReady ? dict.auth.loginTitle : dict.auth.configMissingTitle}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {supabaseReady ? dict.auth.loginSubtitle : dict.auth.configMissingDescription}
              </p>
              <Link
                href="/login"
                className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-brand px-4 text-xs font-medium text-ivory hover:bg-emerald-deep dark:bg-gold dark:text-emerald-deep"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dict.header.signIn}</span>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <SectionHeading title={dict.auth.accountTitle} subtitle={dict.auth.accountSubtitle} />

      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-3 border-b border-border pb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-brand text-gold">
            <UserIcon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">{displayName || user.email}</p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <h3 className="text-sm font-semibold text-foreground">{dict.auth.preferencesTitle}</h3>

          <div className="space-y-1.5">
            <label htmlFor="profile-name" className="block text-xs font-medium text-foreground">
              {dict.auth.displayNameLabel}
            </label>
            <Input
              id="profile-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={dict.auth.displayNamePlaceholder}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="pref-lang" className="block text-xs font-medium text-foreground">
                {dict.header.languageLabel}
              </label>
              <select
                id="pref-lang"
                value={locale}
                onChange={(e) => void setLocale(e.target.value as SupportedLocale)}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                {SUPPORTED_LOCALES.map((code) => (
                  <option key={code} value={code}>
                    {LOCALE_CONFIG[code].nativeName}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pref-theme" className="block text-xs font-medium text-foreground">
                {dict.header.themeLabel}
              </label>
              <select
                id="pref-theme"
                value={theme}
                onChange={(e) => void setTheme(e.target.value as ThemeMode)}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="light">{dict.header.lightMode}</option>
                <option value="dark">{dict.header.darkMode}</option>
                <option value="system">{dict.header.systemMode}</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pref-font" className="block text-xs font-medium text-foreground">
                {dict.auth.fontSizeLabel}
              </label>
              <select
                id="pref-font"
                value={fontSize}
                onChange={(e) => setFontSize(e.target.value as "sm" | "md" | "lg" | "xl")}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm text-foreground"
              >
                <option value="sm">SM</option>
                <option value="md">MD</option>
                <option value="lg">LG</option>
                <option value="xl">XL</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{saving ? dict.auth.loadingButton : dict.auth.savePreferences}</span>
            </Button>
            {saved && (
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-brand dark:text-gold">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {dict.auth.preferencesSaved}
              </span>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}
