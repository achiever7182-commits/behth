/**
 * Shared design tokens for the Islamic AI platform.
 * Consumed by apps/web and future client applications.
 */
export const DESIGN_TOKENS = {
  colors: {
    emeraldPrimary: "#123B2F",
    emeraldDeep: "#0B241D",
    antiqueGold: "#C5A46D",
    warmIvory: "#F7F5EF",
    darkBackground: "#101713",
    secondaryText: "#89958D",
  },
  supportedLocales: ["en", "ar", "ur", "hi"] as const,
} as const;
