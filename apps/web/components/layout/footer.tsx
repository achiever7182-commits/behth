"use client";

import React from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";

export function Footer() {
  const { dict } = useApp();

  const links = [
    { href: "/", label: dict.nav.home },
    { href: "/quran", label: dict.nav.quran },
    { href: "/learn-quran", label: dict.nav.learnQuran },
    { href: "/hadith", label: dict.nav.hadith },
    { href: "/tafseer", label: dict.nav.tafseer },
    { href: "/ai-research", label: dict.nav.aiResearch },
    { href: "/hadith-checker", label: dict.nav.hadithChecker },
    { href: "/library", label: dict.nav.myLibrary },
  ];

  return (
    <footer className="mt-16 border-t border-border/80 bg-muted/45 dark:bg-card/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-brand text-gold">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </div>
              <span className="text-sm font-semibold text-foreground">{dict.brand.name}</span>
            </div>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-muted-foreground">
              {dict.footer.mission}
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              {dict.footer.navigation}
            </h3>
            <ul className="mt-3 space-y-2">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4">
            <div className="rounded-xl border border-gold/25 bg-gold/5 p-4">
              <h3 className="text-xs font-semibold text-emerald-brand dark:text-gold">
                {dict.footer.integrityTitle}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {dict.footer.integrityText}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-border/60 pt-6 text-xs text-muted-foreground">
          {dict.footer.rights}
        </div>
      </div>
    </footer>
  );
}
