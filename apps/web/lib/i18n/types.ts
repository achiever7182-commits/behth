export interface Dictionary {
  brand: {
    name: string;
    tagline: string;
    edition: string;
  };
  nav: {
    home: string;
    quran: string;
    learnQuran: string;
    hadith: string;
    tafseer: string;
    aiResearch: string;
    hadithChecker: string;
    videos: string;
    myLibrary: string;
    primaryLabel: string;
    openMenu: string;
    closeMenu: string;
  };
  header: {
    searchPlaceholder: string;
    searchLabel: string;
    languageLabel: string;
    themeLabel: string;
    lightMode: string;
    darkMode: string;
    systemMode: string;
    signIn: string;
    signUp: string;
    account: string;
    profile: string;
    signOut: string;
    guestLabel: string;
  };
  hero: {
    eyebrow: string;
    headline: string;
    subtext: string;
    primaryCta: string;
    secondaryCta: string;
    searchPlaceholder: string;
    searchButton: string;
    searchNote: string;
    calligraphyCaption: string;
  };
  sections: {
    knowledgeHeading: string;
    knowledgeSubtitle: string;
    continueReadingHeading: string;
    continueReadingSubtitle: string;
    dailyVerseHeading: string;
    dailyVerseSubtitle: string;
    researchPreviewHeading: string;
    researchPreviewSubtitle: string;
    recentHeading: string;
    recentSubtitle: string;
    viewModule: string;
    phaseBadge: string;
    upcomingBadge: string;
    emptyContinueTitle: string;
    emptyContinueDescription: string;
    emptyDailyVerseTitle: string;
    emptyDailyVerseDescription: string;
    emptyRecentTitle: string;
    emptyRecentDescription: string;
    emptyLibraryTitle: string;
    emptyLibraryDescription: string;
    researchPreviewTitle: string;
    researchPreviewDescription: string;
    researchPrinciple1: string;
    researchPrinciple2: string;
    researchPrinciple3: string;
    researchPreviewCta: string;
    apiStatusConnected: string;
    apiStatusOffline: string;
    apiStatusLabel: string;
  };
  modules: {
    quran: {
      title: string;
      shortDescription: string;
      fullDescription: string;
      plannedItems: string[];
    };
    hadith: {
      title: string;
      shortDescription: string;
      fullDescription: string;
      plannedItems: string[];
    };
    tafseer: {
      title: string;
      shortDescription: string;
      fullDescription: string;
      plannedItems: string[];
    };
    aiResearch: {
      title: string;
      shortDescription: string;
      fullDescription: string;
      plannedItems: string[];
    };
    hadithChecker: {
      title: string;
      shortDescription: string;
      fullDescription: string;
      plannedItems: string[];
    };
    library: {
      title: string;
      shortDescription: string;
      fullDescription: string;
    };
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    signupTitle: string;
    signupSubtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    displayNameLabel: string;
    displayNamePlaceholder: string;
    loginButton: string;
    signupButton: string;
    loadingButton: string;
    noAccount: string;
    haveAccount: string;
    goToSignup: string;
    goToLogin: string;
    googleButton: string;
    googleUnavailable: string;
    configMissingTitle: string;
    configMissingDescription: string;
    signupSuccess: string;
    accountTitle: string;
    accountSubtitle: string;
    preferencesTitle: string;
    savePreferences: string;
    preferencesSaved: string;
    fontSizeLabel: string;
    backToHome: string;
  };
  footer: {
    mission: string;
    navigation: string;
    integrityTitle: string;
    integrityText: string;
    rights: string;
  };
}
