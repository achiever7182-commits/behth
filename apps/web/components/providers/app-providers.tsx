"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import type { SupportedLocale, ThemeMode } from "@islamic-ai/shared-types";
import { DEFAULT_LOCALE, isSupportedLocale, LOCALE_CONFIG } from "@/lib/i18n/config";
import { getDictionary, type Dictionary } from "@/lib/i18n";
import { createSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

interface AppContextValue {
  locale: SupportedLocale;
  direction: "ltr" | "rtl";
  fontClass: string;
  dict: Dictionary;
  setLocale: (next: SupportedLocale) => Promise<void>;
  theme: ThemeMode;
  resolvedTheme: "light" | "dark";
  setTheme: (next: ThemeMode) => Promise<void>;
  user: User | null;
  authLoading: boolean;
  supabaseReady: boolean;
  isDemo: boolean;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const LOCALE_STORAGE_KEY = "islamic-ai-locale";
const THEME_STORAGE_KEY = "islamic-ai-theme";

function resolveSystemTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>(DEFAULT_LOCALE);
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">("light");
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isDemo, setIsDemo] = useState<boolean>(false);

  const supabaseReady = isSupabaseConfigured();

  // Initialize from localStorage & cookies
  useEffect(() => {
    const storedLocale = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isSupportedLocale(storedLocale)) {
      setLocaleState(storedLocale);
    }

    const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") {
      setThemeState(storedTheme);
    }

    setIsDemo(document.cookie.split("; ").includes("islamic_ai_demo=1"));
  }, []);

  // Apply document direction, lang, and font class
  useEffect(() => {
    const config = LOCALE_CONFIG[locale];
    document.documentElement.lang = config.code;
    document.documentElement.dir = config.direction;
    document.body.classList.remove(
      "font-locale-en",
      "font-locale-ar",
      "font-locale-ur",
      "font-locale-hi",
    );
    document.body.classList.add(config.fontClass);
  }, [locale]);

  // Apply theme class to <html>
  useEffect(() => {
    const apply = () => {
      const next = theme === "system" ? resolveSystemTheme() : theme;
      setResolvedTheme(next);
      document.documentElement.classList.toggle("dark", next === "dark");
    };
    apply();

    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  // Subscribe to Supabase Auth state and hydrate preferences when signed in
  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;

    const loadUserPreferences = async (userId: string) => {
      const { data } = await supabase
        .from("user_preferences")
        .select("language, theme")
        .eq("user_id", userId)
        .maybeSingle();

      if (!mounted || !data) return;
      if (isSupportedLocale(data.language)) {
        setLocaleState(data.language);
        window.localStorage.setItem(LOCALE_STORAGE_KEY, data.language);
      }
      if (data.theme === "light" || data.theme === "dark" || data.theme === "system") {
        setThemeState(data.theme);
        window.localStorage.setItem(THEME_STORAGE_KEY, data.theme);
      }
    };

    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setUser(data.user ?? null);
      if (data.user) {
        void loadUserPreferences(data.user.id);
      }
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      if (session?.user) {
        void loadUserPreferences(session.user.id);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const setLocale = useCallback(
    async (next: SupportedLocale) => {
      setLocaleState(next);
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
      document.cookie = `islamic_ai_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;

      const supabase = createSupabaseBrowserClient();
      if (supabase && user) {
        await supabase
          .from("profiles")
          .update({ preferred_language: next })
          .eq("id", user.id);
        await supabase
          .from("user_preferences")
          .update({ language: next })
          .eq("user_id", user.id);
      }
    },
    [user],
  );

  const setTheme = useCallback(
    async (next: ThemeMode) => {
      setThemeState(next);
      window.localStorage.setItem(THEME_STORAGE_KEY, next);

      const supabase = createSupabaseBrowserClient();
      if (supabase && user) {
        await supabase.from("profiles").update({ theme: next }).eq("id", user.id);
        await supabase.from("user_preferences").update({ theme: next }).eq("user_id", user.id);
      }
    },
    [user],
  );

  const enterDemoMode = useCallback(() => {
    document.cookie = "islamic_ai_demo=1; path=/; SameSite=Lax";
    document.cookie = "islamic_ai_intro_seen=1; path=/; SameSite=Lax";
    setIsDemo(true);
  }, []);

  const exitDemoMode = useCallback(() => {
    document.cookie = "islamic_ai_demo=; path=/; max-age=0; SameSite=Lax";
    setIsDemo(false);
    window.location.href = "/login";
  }, []);

  const signOut = useCallback(async () => {
    document.cookie = "islamic_ai_demo=; path=/; max-age=0; SameSite=Lax";
    document.cookie = "islamic_ai_intro_seen=; path=/; max-age=0; SameSite=Lax";
    setIsDemo(false);
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    window.location.href = "/login";
  }, []);

  const value = useMemo<AppContextValue>(() => {
    const config = LOCALE_CONFIG[locale];
    return {
      locale,
      direction: config.direction,
      fontClass: config.fontClass,
      dict: getDictionary(locale),
      setLocale,
      theme,
      resolvedTheme,
      setTheme,
      user,
      authLoading,
      supabaseReady,
      isDemo,
      enterDemoMode,
      exitDemoMode,
      signOut,
    };
  }, [
    locale,
    setLocale,
    theme,
    resolvedTheme,
    setTheme,
    user,
    authLoading,
    supabaseReady,
    isDemo,
    enterDemoMode,
    exitDemoMode,
    signOut,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within AppProviders.");
  }
  return ctx;
}
