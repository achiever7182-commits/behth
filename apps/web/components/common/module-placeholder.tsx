"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface ModulePlaceholderProps {
  title: string;
  description: string;
  plannedItems: string[];
  icon: React.ReactNode;
}

export function ModulePlaceholder({
  title,
  description,
  plannedItems,
  icon,
}: ModulePlaceholderProps) {
  const { dict } = useApp();

  return (
    <div className="space-y-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5 rtl:scale-x-[-1]" aria-hidden="true" />
        <span>{dict.auth.backToHome}</span>
      </Link>

      <Card className="relative overflow-hidden p-8 sm:p-10">
        <div className="geometric-pattern pointer-events-none absolute inset-0 opacity-25" aria-hidden="true" />
        <div className="relative max-w-2xl">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-brand text-gold shadow-sm">
              {icon}
            </div>
            <Badge variant="gold">
              <Clock className="me-1 h-3 w-3" aria-hidden="true" />
              {dict.sections.upcomingBadge}
            </Badge>
          </div>

          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {description}
          </p>

          <ul className="mt-6 space-y-2.5">
            {plannedItems.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-foreground/90">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 rounded-xl border border-dashed border-border bg-background/75 p-4 text-xs leading-relaxed text-muted-foreground">
            {dict.footer.integrityText}
          </div>
        </div>
      </Card>
    </div>
  );
}
