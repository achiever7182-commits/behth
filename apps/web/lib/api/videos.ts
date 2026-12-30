// Use same-origin relative path in the browser so Next.js rewrites proxy to the
// FastAPI backend (avoiding Windows localhost/IPv6 mismatches and CORS issues).
const API_BASE_URL =
  typeof window !== "undefined"
    ? ""
    : (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(
        "://localhost:",
        "://127.0.0.1:",
      );

export type VideoVerificationLevel = "approved_channel" | "approved_video" | "unverified";
export type VideoModerationPolicy = "label_unverified" | "approved_only";

export interface VideoItem {
  videoId: string;
  title: string;
  description: string;
  channelId: string;
  channelTitle: string;
  publishedAt: string;
  thumbnailUrl: string;
  duration: string | null;
  viewCount: number | null;
  likeCount: number | null;
  category: string | null;
  verificationStatus: VideoVerificationLevel;
  eligibilityPassed: boolean;
  safetyNote: string;
  embedUrl: string;
  youtubeUrl: string;
}

export interface VideoSearchResponse {
  query: string;
  effectiveQuery: string;
  category: string | null;
  moderationPolicy: VideoModerationPolicy;
  nextPageToken: string | null;
  prevPageToken: string | null;
  totalResults: number;
  cached: boolean;
  items: VideoItem[];
}

export interface VideoCategory {
  name: string;
  description: string;
}

export interface VideoChannelRecord {
  id: string;
  channelId: string;
  channelTitle: string;
  status: "approved" | "pending" | "blocked";
  defaultCategory: string | null;
  notes: string | null;
  moderatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VideoReportRecord {
  id: string;
  videoId: string;
  channelId: string | null;
  videoTitle: string | null;
  reason: string;
  details: string | null;
  reporterId: string;
  status: "open" | "reviewed" | "dismissed" | "actioned";
  reviewedBy: string | null;
  createdAt: string;
}

export interface AdminStatusResponse {
  isAdmin: boolean;
  youtubeConfigured: boolean;
  defaultModerationPolicy: VideoModerationPolicy;
}

interface RequestUserContext {
  userId?: string;
  userEmail?: string;
  adminToken?: string;
}

function buildHeaders(ctx?: RequestUserContext): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (ctx?.userId) headers["X-User-Id"] = ctx.userId;
  if (ctx?.userEmail) headers["X-User-Email"] = ctx.userEmail;
  if (ctx?.adminToken) headers["X-Admin-Token"] = ctx.adminToken;
  return headers;
}

async function fetchVideoJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, { cache: "no-store", ...init });
  if (!res.ok) {
    let message = `Video service error (${res.status})`;
    let parsedJson = false;
    try {
      const body = (await res.json()) as { error?: { message?: string } };
      if (body.error?.message) {
        message = body.error.message;
        parsedJson = true;
      }
    } catch {
      // Non-JSON error body (e.g., Next.js rewrite proxy ECONNREFUSED)
    }
    if (!parsedJson && res.status >= 500) {
      message =
        "Cannot reach the FastAPI backend at http://127.0.0.1:8000. Start it with: uvicorn app.main:app --host 127.0.0.1 --port 8000";
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export const videosApi = {
  getCategories: () => fetchVideoJson<VideoCategory[]>("/api/v1/videos/categories"),

  getAdminStatus: (ctx?: RequestUserContext) =>
    fetchVideoJson<AdminStatusResponse>("/api/v1/videos/admin/status", {
      headers: buildHeaders(ctx),
    }),

  search: (params: {
    q?: string;
    category?: string | null;
    pageToken?: string | null;
    maxResults?: number;
    policy?: VideoModerationPolicy;
  }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set("q", params.q);
    if (params.category) qs.set("category", params.category);
    if (params.pageToken) qs.set("page_token", params.pageToken);
    if (params.maxResults) qs.set("max_results", String(params.maxResults));
    if (params.policy) qs.set("policy", params.policy);
    return fetchVideoJson<VideoSearchResponse>(`/api/v1/videos/search?${qs.toString()}`);
  },

  getCurated: (category?: string | null) => {
    const qs = category ? `?category=${encodeURIComponent(category)}` : "";
    return fetchVideoJson<VideoSearchResponse>(`/api/v1/videos/curated${qs}`);
  },

  getVideoDetail: (videoId: string) =>
    fetchVideoJson<VideoItem>(`/api/v1/videos/watch/${encodeURIComponent(videoId)}`),

  submitReport: (
    payload: {
      videoId: string;
      channelId?: string;
      videoTitle?: string;
      reason: string;
      details?: string;
    },
    ctx?: RequestUserContext,
  ) =>
    fetchVideoJson<VideoReportRecord>("/api/v1/videos/reports", {
      method: "POST",
      headers: buildHeaders(ctx),
      body: JSON.stringify(payload),
    }),

  listChannels: (statusFilter?: string) => {
    const qs = statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : "";
    return fetchVideoJson<VideoChannelRecord[]>(`/api/v1/videos/channels${qs}`);
  },

  moderateChannel: (
    payload: {
      channelId: string;
      channelTitle: string;
      status: "approved" | "pending" | "blocked";
      defaultCategory?: string;
      notes?: string;
    },
    ctx?: RequestUserContext,
  ) =>
    fetchVideoJson<VideoChannelRecord>("/api/v1/videos/admin/channels", {
      method: "POST",
      headers: buildHeaders(ctx),
      body: JSON.stringify(payload),
    }),

  moderateVideo: (
    payload: {
      videoId: string;
      channelId?: string;
      title?: string;
      status: "approved" | "blocked";
      category?: string;
      notes?: string;
    },
    ctx?: RequestUserContext,
  ) =>
    fetchVideoJson("/api/v1/videos/admin/videos", {
      method: "POST",
      headers: buildHeaders(ctx),
      body: JSON.stringify(payload),
    }),

  listReports: (ctx?: RequestUserContext) =>
    fetchVideoJson<VideoReportRecord[]>("/api/v1/videos/admin/reports", {
      headers: buildHeaders(ctx),
    }),

  updateReportStatus: (
    reportId: string,
    status: "open" | "reviewed" | "dismissed" | "actioned",
    ctx?: RequestUserContext,
  ) =>
    fetchVideoJson<VideoReportRecord>(
      `/api/v1/videos/admin/reports/${encodeURIComponent(reportId)}`,
      {
        method: "PATCH",
        headers: buildHeaders(ctx),
        body: JSON.stringify({ status }),
      },
    ),
};
