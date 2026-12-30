"use client";

import { BookMarked } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { ModulePlaceholder } from "@/components/common/module-placeholder";

export default function TafseerPage() {
  const { dict } = useApp();
  return (
    <ModulePlaceholder
      title={dict.modules.tafseer.title}
      description={dict.modules.tafseer.fullDescription}
      plannedItems={dict.modules.tafseer.plannedItems}
      icon={<BookMarked className="h-6 w-6" aria-hidden="true" />}
    />
  );
}
