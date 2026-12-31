"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LogIn, LogOut, Settings, User as UserIcon } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";

export function UserMenu() {
  const { user, signOut, dict, authLoading, isDemo, exitDemoMode } = useApp();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  if (authLoading) {
    return <div className="h-9 w-20 animate-pulse rounded-lg bg-muted" aria-hidden="true" />;
  }

  if (!user) {
    if (isDemo) {
      return (
        <div className="flex items-center gap-1.5">
          <Link
            href="/login"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gold/45 bg-gold/10 px-3 text-xs font-medium text-emerald-deep transition-colors hover:bg-gold/20 dark:text-gold"
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Demo · {dict.header.signIn}</span>
          </Link>
          <button
            type="button"
            onClick={exitDemoMode}
            title="Exit Demo Mode"
            className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      );
    }

    return (
      <Link
        href="/login"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted/70"
      >
        <LogIn className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <span className="hidden sm:inline">{dict.header.signIn}</span>
      </Link>
    );
  }

  const label =
    (user.user_metadata?.display_name as string | undefined) ||
    user.email?.split("@")[0] ||
    dict.header.account;

  return (
    <div className="relative" ref={menuRef}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="h-9 gap-2 rounded-lg"
      >
        <UserIcon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
        <span className="max-w-[110px] truncate">{label}</span>
      </Button>

      {open && (
        <div
          role="menu"
          className="absolute end-0 mt-2 w-56 rounded-xl border border-border bg-card p-1.5 shadow-editorial dark:shadow-editorial-dark z-50"
        >
          <div className="border-b border-border px-3 py-2">
            <p className="truncate text-xs font-semibold text-foreground">{label}</p>
            <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
          </div>
          <Link
            href="/account"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted/70"
          >
            <Settings className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            {dict.header.profile}
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-xs font-medium text-foreground hover:bg-muted/70"
          >
            <LogOut className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            {dict.header.signOut}
          </button>
        </div>
      )}
    </div>
  );
}
