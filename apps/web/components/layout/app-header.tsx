"use client";

import React from "react";
import { Menu } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { GlobalSearch } from "@/components/layout/global-search";
import { LanguageSelector } from "@/components/layout/language-selector";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { UserMenu } from "@/components/layout/user-menu";

interface AppHeaderProps {
  onOpenMobileMenu: () => void;
}

export function AppHeader({ onOpenMobileMenu }: AppHeaderProps) {
  const { dict } = useApp();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b border-border/80 bg-background/90 px-3.5 backdrop-blur-md sm:gap-3 sm:px-6 lg:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={dict.nav.openMenu}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:border-gold/50 hover:bg-muted lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <span className="whitespace-nowrap text-sm font-semibold tracking-tight text-emerald-deep dark:text-foreground lg:hidden">
          {dict.brand.name}
        </span>
        <GlobalSearch variant="header" />
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <LanguageSelector />
        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}
