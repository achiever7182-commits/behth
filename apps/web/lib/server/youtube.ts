import type {
  VideoCategory,
  VideoItem,
  VideoModerationPolicy,
  VideoSearchResponse,
} from "@/lib/api/videos";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";

export const VIDEO_CATEGORIES: VideoCategory[] = [
  { name: "Quran", description: "Quranic studies, memorization guidance, and thematic reflections." },
  { name: "Recitation", description: "Tilawah and Tajweed recitations by recognized Qaris." },
  {
    name: "Tafseer",
    description: "Classical and contemporary Quranic commentary and verse-by-verse lessons.",
  },
  { name: "Hadith", description: "Hadith sciences, Sahih collections, and narrator studies." },
  { name: "Seerah", description: "Life and prophetic biography of Muhammad (peace be upon him)." },
  {
    name: "Islamic History",
    description: "History of the Companions, Islamic civilization, and classical scholars.",
  },
  { name: "Lectures", description: "Educational talks, khutbahs, and scholarly seminars." },
  {
    name: "Arabic Learning",
    description: "Classical and Quranic Arabic grammar, vocabulary, and reading.",
  },
  {
    name: "Kids Islamic Learning",
    description: "Age-appropriate Islamic stories, manners, and Quranic basics.",
  },
];

const CATEGORY_QUERY_MAP: Record<string, string> = {
  Quran: "Quran study lesson surah",
  Recitation: "Quran recitation tilawat tajweed",
  Tafseer: "Quran tafseer exegesis lecture",
  Hadith: "Hadith Sahih Bukhari Muslim explanation",
  Seerah: "Seerah Prophet Muhammad biography",
  "Islamic History": "Islamic history civilization scholars",
  Lectures: "Islamic educational lecture reminder",
  "Arabic Learning": "Learn Quranic Arabic language lesson",
  "Kids Islamic Learning": "Islamic stories kids learning Quran",
};

const DISQUALIFYING_PATTERNS = [
  /\b(tiktok|prank|roast|reaction\s+drama|parody|remix|dj\s+mix|trap\s+beat)\b/i,
  /\b(gambling|casino|betting|crypto\s+giveaway|forex\s+signal)\b/i,
  /\b(hate\s+speech|isis|isil|al-qaeda|terrorism\s+recruitment)\b/i,
  /\b(18\+|nsfw|onlyfans|dating\s+app)\b/i,
];

function isEligible(title: string, description: string): boolean {
  const haystack = `${title} ${description}`;
  return !DISQUALIFYING_PATTERNS.some((re) => re.test(haystack));
}

function getApiKey(): string {
  const key = (process.env.YOUTUBE_API_KEY ?? "").trim();
  if (!key || key === "<PASTE_YOUTUBE_API_KEY_HERE>") {
    throw new Error("YOUTUBE_API_KEY is not configured on the server.");
  }
  return key;
}

interface RawSearchResponse {
  nextPageToken?: string;
  prevPageToken?: string;
  pageInfo?: { totalResults?: number };
  items?: Array<{
    id?: { videoId?: string };
    snippet?: {
      title?: string;
      description?: string;
      channelId?: string;
      channelTitle?: string;
      publishedAt?: string;
      thumbnails?: {
        high?: { url?: string };
        medium?: { url?: string };
        default?: { url?: string };
      };
    };
  }>;
}

interface RawVideosResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      description?: string;
      channelId?: string;
      channelTitle?: string;
      publishedAt?: string;
      thumbnails?: {
        high?: { url?: string };
        medium?: { url?: string };
        default?: { url?: string };
      };
    };
    contentDetails?: { duration?: string };
    statistics?: { viewCount?: string; likeCount?: string };
  }>;
}

function buildEffectiveQuery(query: string, category: string | null): string {
  const trimmed = query.trim();
  if (trimmed) return trimmed;
  if (category && CATEGORY_QUERY_MAP[category]) return CATEGORY_QUERY_MAP[category]!;
  return "Quran recitation Islamic lecture";
}

export async function searchYouTubeVideos(params: {
  q?: string;
  category?: string | null;
  pageToken?: string | null;
  maxResults?: number;
  policy?: VideoModerationPolicy;
}): Promise<VideoSearchResponse> {
  const apiKey = getApiKey();
  const query = (params.q ?? "").trim();
  const category = params.category ?? null;
  const maxResults = Math.min(25, Math.max(1, params.maxResults ?? 12));
  const policy: VideoModerationPolicy =
    params.policy === "approved_only" ? "approved_only" : "label_unverified";
  const effectiveQuery = buildEffectiveQuery(query, category);

  const searchUrl = new URL(`${YOUTUBE_API_BASE}/search`);
  searchUrl.searchParams.set("part", "snippet");
  searchUrl.searchParams.set("type", "video");
  searchUrl.searchParams.set("videoEmbeddable", "true");
  searchUrl.searchParams.set("safeSearch", "strict");
  searchUrl.searchParams.set("maxResults", String(maxResults));
  searchUrl.searchParams.set("q", effectiveQuery);
  searchUrl.searchParams.set("key", apiKey);
  if (params.pageToken) {
    searchUrl.searchParams.set("pageToken", params.pageToken);
  }

  const searchRes = await fetch(searchUrl.toString(), { next: { revalidate: 3600 } });
  if (!searchRes.ok) {
    let msg = `YouTube API returned status ${searchRes.status}.`;
    try {
      const errBody = (await searchRes.json()) as { error?: { message?: string } };
      if (errBody.error?.message) msg = errBody.error.message;
    } catch {
      // keep default
    }
    throw new Error(msg);
  }

  const searchData = (await searchRes.json()) as RawSearchResponse;
  const rawItems = searchData.items ?? [];
  const videoIds = rawItems
    .map((item) => item.id?.videoId)
    .filter((id): id is string => Boolean(id));

  const detailsMap = new Map<
    string,
    { duration: string | null; viewCount: number | null; likeCount: number | null }
  >();

  if (videoIds.length > 0) {
    const detailsUrl = new URL(`${YOUTUBE_API_BASE}/videos`);
    detailsUrl.searchParams.set("part", "contentDetails,statistics");
    detailsUrl.searchParams.set("id", videoIds.join(","));
    detailsUrl.searchParams.set("key", apiKey);

    const detailsRes = await fetch(detailsUrl.toString(), { next: { revalidate: 86400 } });
    if (detailsRes.ok) {
      const detailsData = (await detailsRes.json()) as RawVideosResponse;
      for (const d of detailsData.items ?? []) {
        if (!d.id) continue;
        detailsMap.set(d.id, {
          duration: d.contentDetails?.duration ?? null,
          viewCount: d.statistics?.viewCount ? Number(d.statistics.viewCount) : null,
          likeCount: d.statistics?.likeCount ? Number(d.statistics.likeCount) : null,
        });
      }
    }
  }

  const items: VideoItem[] = rawItems
    .map((raw): VideoItem | null => {
      const videoId = raw.id?.videoId;
      const snippet = raw.snippet;
      if (!videoId || !snippet) return null;
      const title = snippet.title ?? "Untitled video";
      const description = snippet.description ?? "";
      const eligible = isEligible(title, description);
      if (!eligible) return null;

      const meta = detailsMap.get(videoId);
      const thumbnailUrl =
        snippet.thumbnails?.high?.url ??
        snippet.thumbnails?.medium?.url ??
        snippet.thumbnails?.default?.url ??
        `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

      return {
        videoId,
        title,
        description,
        channelId: snippet.channelId ?? "",
        channelTitle: snippet.channelTitle ?? "YouTube Channel",
        publishedAt: snippet.publishedAt ?? "",
        thumbnailUrl,
        duration: meta?.duration ?? null,
        viewCount: meta?.viewCount ?? null,
        likeCount: meta?.likeCount ?? null,
        category,
        verificationStatus: "unverified",
        eligibilityPassed: eligible,
        safetyNote: "Unverified external YouTube content — verify scholarly sources independently.",
        embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
        youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
      };
    })
    .filter((item): item is VideoItem => item !== null);

  return {
    query,
    effectiveQuery,
    category,
    moderationPolicy: policy,
    nextPageToken: searchData.nextPageToken ?? null,
    prevPageToken: searchData.prevPageToken ?? null,
    totalResults: searchData.pageInfo?.totalResults ?? items.length,
    cached: false,
    items,
  };
}

export async function getYouTubeVideoDetail(videoId: string): Promise<VideoItem> {
  const apiKey = getApiKey();
  const url = new URL(`${YOUTUBE_API_BASE}/videos`);
  url.searchParams.set("part", "snippet,contentDetails,statistics");
  url.searchParams.set("id", videoId);
  url.searchParams.set("key", apiKey);

  const res = await fetch(url.toString(), { next: { revalidate: 86400 } });
  if (!res.ok) {
    throw new Error(`YouTube API returned status ${res.status}.`);
  }

  const data = (await res.json()) as RawVideosResponse;
  const raw = data.items?.[0];
  if (!raw || !raw.id || !raw.snippet) {
    throw new Error("Video not found.");
  }

  const snippet = raw.snippet;
  const thumbnailUrl =
    snippet.thumbnails?.high?.url ??
    snippet.thumbnails?.medium?.url ??
    snippet.thumbnails?.default?.url ??
    `https://i.ytimg.com/vi/${raw.id}/hqdefault.jpg`;

  return {
    videoId: raw.id,
    title: snippet.title ?? "Untitled video",
    description: snippet.description ?? "",
    channelId: snippet.channelId ?? "",
    channelTitle: snippet.channelTitle ?? "YouTube Channel",
    publishedAt: snippet.publishedAt ?? "",
    thumbnailUrl,
    duration: raw.contentDetails?.duration ?? null,
    viewCount: raw.statistics?.viewCount ? Number(raw.statistics.viewCount) : null,
    likeCount: raw.statistics?.likeCount ? Number(raw.statistics.likeCount) : null,
    category: null,
    verificationStatus: "unverified",
    eligibilityPassed: isEligible(snippet.title ?? "", snippet.description ?? ""),
    safetyNote: "Unverified external YouTube content — verify scholarly sources independently.",
    embedUrl: `https://www.youtube-nocookie.com/embed/${raw.id}`,
    youtubeUrl: `https://www.youtube.com/watch?v=${raw.id}`,
  };
}
