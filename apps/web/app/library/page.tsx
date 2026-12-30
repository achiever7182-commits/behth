"use client";

import Link from "next/link";
import { Library, LogIn } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { EmptyState } from "@/components/common/empty-state";
import { SectionHeading } from "@/components/common/section-heading";

export default function LibraryPage() {
  const { dict, user } = useApp();

  return (
    <div className="space-y-6">
      <SectionHeading
        title={dict.modules.library.title}
        subtitle={dict.modules.library.fullDescription}
      />

      <EmptyState
        icon={<Library className="h-5 w-5" aria-hidden="true" />}
        title={dict.sections.emptyLibraryTitle}
        description={dict.sections.emptyLibraryDescription}
        action={
          !user ? (
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-brand px-4 text-xs font-medium text-ivory hover:bg-emerald-deep dark:bg-gold dark:text-emerald-deep"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{dict.header.signIn}</span>
            </Link>
          ) : undefined
        }
      />
    </div>
  );
}
