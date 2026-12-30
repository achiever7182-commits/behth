"use client";

import { ScrollText } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export default function HadithPage() {
  const { dict } = useApp();
  return (
    <ModulePlaceholder
      title={dict.modules.hadith.title}
      description={dict.modules.hadith.fullDescription}
      plannedItems={dict.modules.hadith.plannedItems}
      icon={<ScrollText className="h-6 w-6" aria-hidden="true" />}
    />
  );
}
