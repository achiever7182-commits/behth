"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useApp } from "@/components/providers/app-providers";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme, dict } = useApp();

  const toggle = () => {
    void setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={toggle}
      aria-label={dict.header.themeLabel}
      title={resolvedTheme === "dark" ? dict.header.lightMode : dict.header.darkMode}
      className="h-9 w-9 rounded-lg"
    >
      {resolvedTheme === "dark" ? (
        <Sun className="h-4 w-4 text-gold" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-emerald-brand" aria-hidden="true" />
      )}
    </Button>
  );
}
