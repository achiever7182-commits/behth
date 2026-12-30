import type { Metadata } from "next";
import { Amiri, Inter, Noto_Nastaliq_Urdu, Noto_Sans_Devanagari } from "next/font/google";
import { AppProviders } from "@/components/providers/app-providers";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

const notoNastaliqUrdu = Noto_Nastaliq_Urdu({
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  variable: "--font-noto-nastaliq-urdu",
  display: "swap",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-sans-devanagari",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Islamic AI — Multilingual Islamic Knowledge & Research Platform",
    template: "%s | Islamic AI",
  },
  description:
    "A connected space for exploring the Quran, studying the Sunnah, understanding Tafseer, and researching Islamic knowledge with transparent sources.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${inter.variable} ${amiri.variable} ${notoNastaliqUrdu.variable} ${notoSansDevanagari.variable}`}
    >
      <body className="font-locale-en min-h-screen bg-background text-foreground">
        <AppProviders>
          <AppShell>{children}</AppShell>
        </AppProviders>
      </body>
    </html>
  );
}
