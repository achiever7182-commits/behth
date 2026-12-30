import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface FeatureCardProps {
  href: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  badgeLabel?: string;
  actionLabel: string;
}

export function FeatureCard({
  href,
  title,
  description,
  icon,
  badgeLabel,
  actionLabel,
}: FeatureCardProps) {
  return (
    <Link href={href} className="group block h-full focus:outline-none">
      <Card className="flex h-full flex-col p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-gold/50 group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-brand/10 text-emerald-brand ring-1 ring-emerald-brand/15 transition-colors group-hover:bg-emerald-brand group-hover:text-gold dark:bg-gold/10 dark:text-gold dark:ring-gold/25">
            {icon}
          </div>
          {badgeLabel && <Badge variant="gold">{badgeLabel}</Badge>}
        </div>

        <h3 className="mt-5 text-base font-semibold tracking-tight text-foreground">{title}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{description}</p>

        <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-brand transition-colors group-hover:text-gold dark:text-gold">
          <span>{actionLabel}</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:scale-x-[-1]"
            aria-hidden="true"
          />
        </div>
      </Card>
    </Link>
  );
}
