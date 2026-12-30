"use client";

import { ShieldCheck } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export default function HadithCheckerPage() {
  const { dict } = useApp();
  return (
    <ModulePlaceholder
      title={dict.modules.hadithChecker.title}
      description={dict.modules.hadithChecker.fullDescription}
      plannedItems={dict.modules.hadithChecker.plannedItems}
      icon={<ShieldCheck className="h-6 w-6" aria-hidden="true" />}
    />
  );
}
