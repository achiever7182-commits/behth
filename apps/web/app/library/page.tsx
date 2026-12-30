"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Bookmark,
  Clock,
  Library,
  Loader2,
  LogIn,
  LogOut,
  Settings,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeading } from "@/components/common/section-heading";

interface SupabaseBookmark {
  id: string;
  content_type: string;
  content_id: string;
  created_at: string;
}

interface SupabaseProgress {
  surah_number: number;
  ayah_number: number;
  updated_at: string;
}

export default function LibraryPage() {
  const { dict, user, authLoading, supabaseReady, signOut } = useApp();
  const [bookmarks, setBookmarks] = useState<SupabaseBookmark[]>([]);
  const [progress, setProgress] = useState<SupabaseProgress | null>(null);
  const [dataLoading, setDataLoading] = useState(false);

  useEffect(() => {
    if (!user) {
      setBookmarks([]);
      setProgress(null);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;
    setDataLoading(true);
    Promise.all([
      supabase
        .from("user_bookmarks")
        .select("id, content_type, content_id, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("user_reading_progress")
        .select("surah_number, ayah_number, updated_at")
        .eq("user_id", user.id)
        .maybeSingle(),
    ])
      .then(([bmRes, progRes]) => {
        if (!mounted) return;
        if (bmRes.data) setBookmarks(bmRes.data as SupabaseBookmark[]);
        if (progRes.data) setProgress(progRes.data as SupabaseProgress);
        setDataLoading(false);
      })
      .catch(() => {
        if (!mounted) return;
        setDataLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user]);

  const handleRemoveBookmark = async (id: string) => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase || !user) return;
    await supabase.from("user_bookmarks").delete().eq("id", id).eq("user_id", user.id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-gold" />
        <span>Loading your library...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="space-y-6">
        <SectionHeading
          title={dict.modules.library.title}
          subtitle={dict.modules.library.fullDescription}
        />

        <Card className="relative overflow-hidden p-8 sm:p-10">
          <div
            className="geometric-pattern pointer-events-none absolute inset-0 opacity-25"
            aria-hidden="true"
          />
          <div className="relative mx-auto max-w-lg text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-brand text-gold">
              <Library className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-5 text-xl font-semibold text-foreground">
              Sign in to access My Library
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Your bookmarks, reading progress, and preferences are synced securely with Supabase
              and protected by PostgreSQL Row Level Security.
            </p>

            {supabaseReady && (
              <Badge variant="success" className="mt-4">
                Supabase Auth Connected
              </Badge>
            )}

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login?next=/library"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-emerald-brand px-6 text-sm font-medium text-ivory shadow-sm hover:bg-emerald-deep dark:bg-gold dark:text-emerald-deep dark:hover:bg-gold/90"
              >
                <LogIn className="h-4 w-4" aria-hidden="true" />
                <span>{dict.header.signIn}</span>
              </Link>
              <Link
                href="/signup?next=/library"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-card px-6 text-sm font-medium text-foreground hover:border-gold/50 hover:bg-muted/60"
              >
                <UserPlus className="h-4 w-4 text-gold" aria-hidden="true" />
                <span>{dict.header.signUp}</span>
              </Link>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const displayName =
    (user.user_metadata?.display_name as string | undefined) || user.email?.split("@")[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="success">Signed in · {user.email}</Badge>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {displayName ? `${displayName}'s Library` : dict.modules.library.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {dict.modules.library.fullDescription}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/account"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-muted/70"
          >
            <Settings className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Preferences</span>
          </Link>
          <Button type="button" variant="outline" size="sm" onClick={() => void signOut()}>
            <LogOut className="h-3.5 w-3.5" />
            <span>{dict.header.signOut}</span>
          </Button>
        </div>
      </div>

      {/* Reading Progress */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-brand/10 text-emerald-brand dark:bg-gold/15 dark:text-gold">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Reading Progress</h2>
              <p className="text-xs text-muted-foreground">
                {progress
                  ? `Last read: Surah ${progress.surah_number}, Ayah ${progress.ayah_number}`
                  : "No reading position saved yet."}
              </p>
            </div>
          </div>

          <Link
            href="/quran"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-brand px-4 text-xs font-medium text-ivory hover:bg-emerald-deep dark:bg-gold dark:text-emerald-deep"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Open Quran Explorer</span>
          </Link>
        </div>
      </Card>

      {/* Bookmarks */}
      <div className="space-y-4">
        <SectionHeading
          title="Saved Bookmarks"
          subtitle="Bookmarks synced to your Supabase account with Row Level Security."
        />

        {dataLoading ? (
          <div className="h-32 animate-pulse rounded-2xl bg-muted" />
        ) : bookmarks.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-5 w-5" />}
            title="No bookmarks yet"
            description="Open the Quran Explorer and click the bookmark icon on any Ayah to save it here."
            action={
              <Link
                href="/quran"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-brand px-4 text-xs font-medium text-ivory hover:bg-emerald-deep dark:bg-gold dark:text-emerald-deep"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Explore Quran</span>
              </Link>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarks.map((bm) => (
              <Card key={bm.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <Badge variant="gold" className="uppercase text-[10px]">
                    {bm.content_type}
                  </Badge>
                  <p className="mt-1.5 truncate text-sm font-semibold text-foreground">
                    {bm.content_type === "quran" ? `Quran ${bm.content_id}` : bm.content_id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveBookmark(bm.id)}
                  aria-label="Remove bookmark"
                  className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
