import type { Dictionary } from "@/lib/i18n/types";

export const en: Dictionary = {
  brand: {
    name: "Islamic AI",
    tagline: "Knowledge Research Platform",
    edition: "Phase 01 · Foundation",
  },
  nav: {
    home: "Home",
    quran: "Quran",
    learnQuran: "Learn Quran",
    hadith: "Hadith",
    tafseer: "Tafseer",
    aiResearch: "AI Research",
    hadithChecker: "Hadith Checker",
    myLibrary: "My Library",
    primaryLabel: "Primary navigation",
    openMenu: "Open navigation menu",
    closeMenu: "Close navigation menu",
  },
  header: {
    searchPlaceholder: "Search across future collections...",
    searchLabel: "Global knowledge search",
    languageLabel: "Select language",
    themeLabel: "Toggle color theme",
    lightMode: "Light",
    darkMode: "Dark",
    systemMode: "System",
    signIn: "Sign in",
    signUp: "Create account",
    account: "Account",
    profile: "Profile & Preferences",
    signOut: "Sign out",
    guestLabel: "Guest researcher",
  },
  hero: {
    eyebrow: "Multilingual Research Ecosystem",
    headline: "Explore. Understand. Discover.",
    subtext:
      "A connected space for exploring the Quran, studying the Sunnah, understanding Tafseer and researching Islamic knowledge with transparent sources.",
    primaryCta: "Explore Quran",
    secondaryCta: "Start Research",
    searchPlaceholder: "Search verses, hadith references, topics, or tafseer...",
    searchButton: "Search",
    searchNote:
      "Corpus indexing begins in Phase 02. No unverified or fabricated religious text is displayed.",
    calligraphyCaption: "Foundation Architecture",
  },
  sections: {
    knowledgeHeading: "Explore Islamic Knowledge",
    knowledgeSubtitle:
      "Structured entry points for verified textual corpora, classical commentary, and source-grounded research tools.",
    continueReadingHeading: "Continue Reading",
    continueReadingSubtitle: "Your latest Quran reading position across sessions.",
    dailyVerseHeading: "Daily Quran Reflection",
    dailyVerseSubtitle: "Reserved for verified Uthmani text and authenticated translations.",
    researchPreviewHeading: "Source-Grounded Research Assistant",
    researchPreviewSubtitle:
      "Designed from the ground up for scholarly transparency, never unverified generation.",
    recentHeading: "Recently Visited",
    recentSubtitle: "Quickly return to studied chapters, narrations, and research notes.",
    viewModule: "Open module",
    phaseBadge: "Foundation Ready",
    upcomingBadge: "Phase 02+",
    emptyContinueTitle: "No reading progress yet",
    emptyContinueDescription:
      "Once the verified Quran corpus is connected in Phase 02, your saved Surah and Ayah position will appear here.",
    emptyDailyVerseTitle: "Awaiting verified Quran edition",
    emptyDailyVerseDescription:
      "To preserve textual integrity, this space intentionally displays no placeholder or unverified Quranic quotations.",
    emptyRecentTitle: "Your study history is empty",
    emptyRecentDescription:
      "Recently opened Surahs, Hadith chapters, Tafseer excerpts, and research threads will be listed here.",
    emptyLibraryTitle: "Your personal library is ready",
    emptyLibraryDescription:
      "Bookmarks and reading progress are protected by PostgreSQL Row Level Security and scoped strictly to your account.",
    researchPreviewTitle: "Architecture built for citation integrity",
    researchPreviewDescription:
      "Every future AI answer will be retrieved from registered, licensed Islamic sources in our database with traceable citations and explicit scholarly disclaimers.",
    researchPrinciple1: "Retrieval-augmented grounding over verified corpora via pgvector.",
    researchPrinciple2: "Explicit source registry tracking edition, licence, and attribution.",
    researchPrinciple3: "Human scholar verification workflow for Hadith authentication reports.",
    researchPreviewCta: "View AI Research module",
    apiStatusConnected: "API Connected",
    apiStatusOffline: "API Offline",
    apiStatusLabel: "Backend status",
  },
  modules: {
    quran: {
      title: "Quran Explorer",
      shortDescription:
        "Complete Uthmani mushaf prepared for 114 Surahs, 6,236 Ayahs, multiple translations, audio, and word-level morphology.",
      fullDescription:
        "The Quran module will provide verified Arabic Uthmani script rendered with Quran-compatible typography, side-by-side multilingual translations, audio recitation, and word-by-word analysis.",
      plannedItems: [
        "114 Surahs and 6,236 Ayahs from a verified source edition",
        "Multilingual translations in Arabic, English, Urdu, and Hindi",
        "Word-level morphology, root index, and verse audio",
      ],
    },
    hadith: {
      title: "Hadith Library",
      shortDescription:
        "Major authentic collections with Arabic text, translations, narrator chains, scholarly gradings, and variant narrations.",
      fullDescription:
        "Designed for structured reading and cross-collection comparison with preserved book/chapter numbering, complete Arabic matn, and documented scholarly gradings.",
      plannedItems: [
        "Major canonical collections with edition and numbering provenance",
        "Arabic matn alongside verified multilingual translations",
        "Linked narrator chains (isnad) and cross-referenced variants",
      ],
    },
    tafseer: {
      title: "Tafseer Library",
      shortDescription:
        "Classical and contemporary exegetical works with explicit scholar attribution, original references, and edition metadata.",
      fullDescription:
        "Read and compare classical and contemporary Quranic commentary with transparent author biographies, publication details, and linked verse indices.",
      plannedItems: [
        "Classical and contemporary Tafseer works with attribution",
        "Side-by-side verse commentary comparison",
        "Edition, publisher, and translation provenance metadata",
      ],
    },
    aiResearch: {
      title: "AI Research Assistant",
      shortDescription:
        "Multilingual semantic search and retrieval-augmented research anchored strictly in registered, citable Islamic sources.",
      fullDescription:
        "Built on PostgreSQL with pgvector readiness, the research assistant will retrieve passages before synthesizing summaries—highlighting direct citations and areas of scholarly difference.",
      plannedItems: [
        "Multilingual semantic search powered by pgvector",
        "Source-grounded RAG with mandatory citation validation",
        "Transparent distinction between primary text and commentary",
      ],
    },
    hadithChecker: {
      title: "Hadith Authentication Lab",
      shortDescription:
        "Structured research workspace for isnad extraction, narrator resolution, Jarh wa Ta'dil, matn comparison, and scholar review.",
      fullDescription:
        "An academic toolkit supporting isnad graph inspection, biographical dictionary lookups, chain continuity checks, and human scholar verification workflows.",
      plannedItems: [
        "Isnad extraction and narrator entity resolution",
        "Jarh wa Ta'dil scholarly assessment records",
        "Matn comparison and human scholar sign-off workflow",
      ],
    },
    library: {
      title: "My Library",
      shortDescription:
        "Personal bookmarks, reading progress, and saved research notes secured by per-user Row Level Security.",
      fullDescription:
        "Manage your personal bookmarks across Quran, Hadith, Tafseer, and AI Research alongside your saved reading preferences.",
    },
  },
  auth: {
    loginTitle: "Sign in to Islamic AI",
    loginSubtitle: "Access your protected library, reading progress, and language preferences.",
    signupTitle: "Create a researcher account",
    signupSubtitle: "Sync bookmarks, typography, and reading preferences securely across devices.",
    emailLabel: "Email address",
    emailPlaceholder: "name@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter your password",
    displayNameLabel: "Display name",
    displayNamePlaceholder: "Your name",
    loginButton: "Sign in",
    signupButton: "Create account",
    loadingButton: "Please wait...",
    noAccount: "New to Islamic AI?",
    haveAccount: "Already have an account?",
    goToSignup: "Create an account",
    goToLogin: "Sign in",
    googleButton: "Continue with Google",
    googleUnavailable:
      "Google sign-in is prepared but disabled until OAuth credentials are configured in Supabase.",
    configMissingTitle: "Supabase credentials not configured",
    configMissingDescription:
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in apps/web/.env.local to enable live authentication.",
    signupSuccess:
      "Account created. Please check your email inbox if confirmation is enabled in your Supabase project.",
    accountTitle: "Account & Preferences",
    accountSubtitle: "Manage your profile, language, theme, and reading settings.",
    preferencesTitle: "Reading & Display Preferences",
    savePreferences: "Save preferences",
    preferencesSaved: "Preferences saved.",
    fontSizeLabel: "Base text size",
    backToHome: "Back to home",
  },
  footer: {
    mission:
      "A long-term multilingual research ecosystem built for academic rigor, textual preservation, and transparent sourcing.",
    navigation: "Platform",
    integrityTitle: "Source Integrity Notice",
    integrityText:
      "Phase 01 establishes application architecture only. No unverified Quranic verses, Hadith texts, or fabricated citations are included.",
    rights: "Islamic AI Foundation. Built with reverence for authentic scholarship.",
  },
};
