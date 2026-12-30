"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  PlaySquare,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import {
  videosApi,
  type AdminStatusResponse,
  type VideoCategory,
  type VideoChannelRecord,
  type VideoItem,
  type VideoModerationPolicy,
  type VideoReportRecord,
} from "@/lib/api/videos";
import { useApp } from "@/components/providers/app-providers";
import { VideoCard } from "@/components/videos/video-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function VideoExplorer() {
  const { user } = useApp();
  const userCtx = {
    userId: user?.id,
    userEmail: user?.email ?? undefined,
  };

  // Catalog & Admin status
  const [categories, setCategories] = useState<VideoCategory[]>([]);
  const [adminStatus, setAdminStatus] = useState<AdminStatusResponse | null>(null);

  // Search & filter state
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [policy, setPolicy] = useState<VideoModerationPolicy>("label_unverified");
  const [pageToken, setPageToken] = useState<string | null>(null);

  // Results state
  const [curatedItems, setCuratedItems] = useState<VideoItem[]>([]);
  const [items, setItems] = useState<VideoItem[]>([]);
  const [nextPageToken, setNextPageToken] = useState<string | null>(null);
  const [prevPageToken, setPrevPageToken] = useState<string | null>(null);
  const [isCached, setIsCached] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Report modal state
  const [reportTarget, setReportTarget] = useState<VideoItem | null>(null);
  const [reportReason, setReportReason] = useState("Misleading or unverified religious claim");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportMessage, setReportMessage] = useState<string | null>(null);

  // Admin panel state
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [channels, setChannels] = useState<VideoChannelRecord[]>([]);
  const [reports, setReports] = useState<VideoReportRecord[]>([]);

  // Debounce search input (450ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
      setPageToken(null);
    }, 450);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Initial categories + admin check
  useEffect(() => {
    Promise.all([
      videosApi.getCategories().catch(() => [] as VideoCategory[]),
      videosApi.getAdminStatus(userCtx).catch(() => null),
    ]).then(([cats, status]) => {
      setCategories(cats);
      setAdminStatus(status);
      if (status?.defaultModerationPolicy) {
        setPolicy(status.defaultModerationPolicy);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?.email]);

  const loadVideos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!debouncedQuery && !pageToken) {
        const [curatedRes, searchRes] = await Promise.all([
          videosApi.getCurated(selectedCategory),
          videosApi.search({
            q: "",
            category: selectedCategory,
            maxResults: 12,
            policy,
          }),
        ]);
        setCuratedItems(curatedRes.items);
        setItems(searchRes.items);
        setNextPageToken(searchRes.nextPageToken);
        setPrevPageToken(searchRes.prevPageToken);
        setIsCached(searchRes.cached);
      } else {
        const res = await videosApi.search({
          q: debouncedQuery,
          category: selectedCategory,
          pageToken,
          maxResults: 12,
          policy,
        });
        setItems(res.items);
        setNextPageToken(res.nextPageToken);
        setPrevPageToken(res.prevPageToken);
        setIsCached(res.cached);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Islamic videos.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, selectedCategory, pageToken, policy]);

  useEffect(() => {
    void loadVideos();
  }, [loadVideos]);

  const loadAdminData = useCallback(async () => {
    if (!adminStatus?.isAdmin) return;
    try {
      const [chList, repList] = await Promise.all([
        videosApi.listChannels(),
        videosApi.listReports(userCtx),
      ]);
      setChannels(chList);
      setReports(repList);
    } catch {
      // Ignore if unauthorized
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminStatus?.isAdmin, user?.id, user?.email]);

  useEffect(() => {
    if (showAdminPanel) {
      void loadAdminData();
    }
  }, [showAdminPanel, loadAdminData]);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    setReportSubmitting(true);
    try {
      await videosApi.submitReport(
        {
          videoId: reportTarget.videoId,
          channelId: reportTarget.channelId,
          videoTitle: reportTarget.title,
          reason: reportReason,
          details: reportDetails.trim() || undefined,
        },
        userCtx,
      );
      setReportMessage("Thank you. Your report has been logged for moderator review.");
      setReportDetails("");
      setTimeout(() => {
        setReportTarget(null);
        setReportMessage(null);
      }, 1500);
    } catch (err) {
      setReportMessage(err instanceof Error ? err.message : "Failed to submit report.");
    } finally {
      setReportSubmitting(false);
    }
  };

  const handleApproveChannel = async (video: VideoItem) => {
    await videosApi.moderateChannel(
      {
        channelId: video.channelId,
        channelTitle: video.channelTitle,
        status: "approved",
        defaultCategory: video.category ?? selectedCategory ?? undefined,
      },
      userCtx,
    );
    void loadVideos();
    void loadAdminData();
  };

  const handleBlockChannel = async (video: VideoItem) => {
    await videosApi.moderateChannel(
      {
        channelId: video.channelId,
        channelTitle: video.channelTitle,
        status: "blocked",
      },
      userCtx,
    );
    void loadVideos();
    void loadAdminData();
  };

  const handleBlockVideo = async (video: VideoItem) => {
    await videosApi.moderateVideo(
      {
        videoId: video.videoId,
        channelId: video.channelId,
        title: video.title,
        status: "blocked",
      },
      userCtx,
    );
    void loadVideos();
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="relative overflow-hidden border-border bg-gradient-to-br from-card via-card to-emerald-brand/5 p-6 shadow-editorial dark:to-emerald-deep/50 dark:shadow-editorial-dark">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="gold">
                <PlaySquare className="me-1 h-3 w-3" />
                Islamic Video Discovery
              </Badge>
              <Badge variant="neutral">Powered by YouTube Data API v3</Badge>
              {isCached && <Badge variant="success">Cached</Badge>}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Educational Lectures, Recitations & Lessons
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
              Search across English, Arabic, Urdu, and transliterated Islamic topics with
              channel verification labels, content-safety filtering, and official YouTube
              playback.
            </p>
          </div>

          {adminStatus?.isAdmin && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowAdminPanel((v) => !v)}
            >
              <Shield className="me-1.5 h-4 w-4" />
              Moderation Console
            </Button>
          )}
        </div>

        {/* Content Safety Notice */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-brand/25 bg-emerald-brand/5 px-3.5 py-2.5 text-xs text-foreground dark:border-gold/25 dark:bg-gold/5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-brand dark:text-gold" />
          <p>
            <span className="font-semibold">Content Safety & Verification:</span> Automated
            metadata filters do not guarantee religious authenticity. Videos from{" "}
            <strong>Approved Channels</strong> are explicitly distinguished from{" "}
            <strong>Unverified Channels</strong>.
          </p>
        </div>
      </Card>

      {/* Admin Moderation Console */}
      {adminStatus?.isAdmin && showAdminPanel && (
        <Card className="space-y-4 border-gold/40 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Admin Channel & Report Moderation
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setShowAdminPanel(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Moderated Channels ({channels.length})
              </h3>
              <div className="max-h-48 space-y-2 overflow-y-auto text-xs">
                {channels.length === 0 ? (
                  <p className="text-muted-foreground">No channels moderated yet.</p>
                ) : (
                  channels.map((ch) => (
                    <div
                      key={ch.id}
                      className="flex items-center justify-between rounded-lg border border-border p-2"
                    >
                      <span className="truncate font-medium">{ch.channelTitle}</span>
                      <Badge variant={ch.status === "approved" ? "success" : "neutral"}>
                        {ch.status}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                User Reports ({reports.length})
              </h3>
              <div className="max-h-48 space-y-2 overflow-y-auto text-xs">
                {reports.length === 0 ? (
                  <p className="text-muted-foreground">No content reports submitted.</p>
                ) : (
                  reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border p-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium">{rep.videoTitle || rep.videoId}</p>
                        <p className="truncate text-muted-foreground">{rep.reason}</p>
                      </div>
                      <Badge variant="neutral">{rep.status}</Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Search & Policy Bar */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Quran, Tafseer, Hadith, Seerah, تلاوة القرآن, سیرت..."
              className="ps-10"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput("")}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={policy}
            onChange={(e) => {
              setPolicy(e.target.value as VideoModerationPolicy);
              setPageToken(null);
            }}
            className="h-10 rounded-xl border border-border bg-background px-3 text-sm text-foreground"
          >
            <option value="label_unverified">All Eligible (Label Unverified)</option>
            <option value="approved_only">Approved Channels Only</option>
          </select>
        </div>

        {/* Category Pills */}
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory(null);
              setPageToken(null);
            }}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              selectedCategory === null
                ? "bg-emerald-brand text-ivory dark:bg-gold dark:text-emerald-deep"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.name);
                setPageToken(null);
              }}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                selectedCategory === cat.name
                  ? "bg-emerald-brand text-ivory dark:bg-gold dark:text-emerald-deep"
                  : "bg-muted text-muted-foreground hover:text-foreground",
              )}
              title={cat.description}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </Card>

      {/* Error Banner */}
      {error && (
        <Card className="border-destructive/40 bg-destructive/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <Button variant="secondary" size="sm" onClick={() => void loadVideos()}>
              <RefreshCw className="me-1.5 h-3.5 w-3.5" />
              Retry
            </Button>
          </div>
        </Card>
      )}

      {/* Curated Recommendations */}
      {!debouncedQuery && !pageToken && curatedItems.length > 0 && !loading && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-emerald-brand dark:text-gold" />
            <h2 className="text-base font-semibold text-foreground">
              Curated Recommendations
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {curatedItems.slice(0, 4).map((video) => (
              <VideoCard
                key={`curated-${video.videoId}`}
                video={video}
                isAdmin={adminStatus?.isAdmin}
                onReport={setReportTarget}
                onApproveChannel={handleApproveChannel}
                onBlockChannel={handleBlockChannel}
                onBlockVideo={handleBlockVideo}
              />
            ))}
          </div>
        </section>
      )}

      {/* Main Results */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            {debouncedQuery
              ? `Results for "${debouncedQuery}"`
              : selectedCategory
                ? `${selectedCategory} Videos`
                : "Discover Islamic Educational Videos"}
          </h2>

          {(prevPageToken || nextPageToken) && (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={!prevPageToken || loading}
                onClick={() => setPageToken(prevPageToken)}
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!nextPageToken || loading}
                onClick={() => setPageToken(nextPageToken)}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>

        {loading ? (
          <Card className="flex items-center justify-center py-16 text-sm text-muted-foreground">
            <Loader2 className="me-2.5 h-5 w-5 animate-spin text-emerald-brand dark:text-gold" />
            Loading Islamic educational videos...
          </Card>
        ) : items.length === 0 && !error ? (
          <Card className="py-14 text-center text-sm text-muted-foreground">
            No eligible videos found for the current filter. Try another query or switch
            moderation policy.
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((video) => (
              <VideoCard
                key={video.videoId}
                video={video}
                isAdmin={adminStatus?.isAdmin}
                onReport={setReportTarget}
                onApproveChannel={handleApproveChannel}
                onBlockChannel={handleBlockChannel}
                onBlockVideo={handleBlockVideo}
              />
            ))}
          </div>
        )}
      </section>

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <Card className="w-full max-w-md space-y-4 p-6">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-foreground">Report Content</h3>
                <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                  {reportTarget.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitReport} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Reason
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground"
                >
                  <option>Misleading or unverified religious claim</option>
                  <option>Off-topic or non-educational content</option>
                  <option>Inappropriate audio/visual content</option>
                  <option>Spam or clickbait</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Additional details (optional)
                </label>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground"
                  placeholder="Share context for platform moderators..."
                />
              </div>

              {reportMessage && (
                <p className="text-xs font-medium text-emerald-brand dark:text-gold">
                  {reportMessage}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setReportTarget(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={reportSubmitting}>
                  {reportSubmitting ? "Submitting..." : "Submit Report"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
