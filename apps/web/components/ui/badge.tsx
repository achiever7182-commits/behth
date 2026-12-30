import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary/10 text-primary dark:bg-gold/15 dark:text-gold",
        gold: "border-gold/40 bg-gold/10 text-emerald-deep dark:text-gold",
        neutral: "border-border bg-muted/60 text-muted-foreground",
        success:
          "border-emerald-brand/25 bg-emerald-brand/10 text-emerald-brand dark:border-gold/35 dark:bg-gold/15 dark:text-gold",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
