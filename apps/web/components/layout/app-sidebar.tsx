"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked,
  BookOpen,
  Compass,
  GraduationCap,
  Home,
  Library,
  ScrollText,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { cn } from "@/lib/utils";

interface AppSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({ mobileOpen, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname();
  const { dict } = useApp();

  const navItems = [
    { href: "/", label: dict.nav.home, icon: Home },
    { href: "/quran", label: dict.nav.quran, icon: BookOpen },
    { href: "/learn-quran", label: dict.nav.learnQuran, icon: GraduationCap },
    { href: "/hadith", label: dict.nav.hadith, icon: ScrollText },
    { href: "/tafseer", label: dict.nav.tafseer, icon: BookMarked },
    { href: "/ai-research", label: dict.nav.aiResearch, icon: Sparkles },
    { href: "/hadith-checker", label: dict.nav.hadithChecker, icon: ShieldCheck },
    { href: "/library", label: dict.nav.myLibrary, icon: Library },
  ];

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-border/80 px-5">
        <Link href="/" onClick={onCloseMobile} className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-brand text-gold shadow-sm ring-1 ring-gold/30 transition-transform group-hover:scale-[1.03]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-sm font-semibold tracking-tight text-foreground">
              {dict.brand.name}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              {dict.brand.tagline}
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={dict.nav.closeMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted lg:hidden"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <nav aria-label={dict.nav.primaryLabel} className="flex-1 overflow-y-auto px-3 py-5">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onCloseMobile}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors min-h-[44px]",
                    active
                      ? "bg-emerald-brand text-ivory shadow-sm dark:bg-gold/15 dark:text-gold dark:ring-1 dark:ring-gold/30"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                  )}
                >
                  <Icon
                    className={cn("h-4 w-4 shrink-0", active ? "text-gold" : "text-muted-foreground")}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border/80 p-4">
        <div className="rounded-xl border border-gold/25 bg-gold/5 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-brand dark:text-gold">
            {dict.brand.edition}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {dict.footer.integrityTitle}
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:start-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-e border-border bg-card/90 backdrop-blur-md">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-emerald-deep/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 start-0 w-72 max-w-[85vw] border-e border-border bg-card shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
