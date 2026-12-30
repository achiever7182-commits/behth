"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  Flag,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { videosApi, type VideoItem } from "@/lib/api/videos";
import { useApp } from "@/components/providers/app-providers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function VideoWatchPage() {
  const params = useParams<{ videoId: string }>();
  const videoId = params?.videoId ?? "";
  const { user } = useApp();

  const [video, setVideo] = useState<VideoItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("Misleading or unverified religious claim");
  const [reportDetails, setReportDetails] = useState("");
  const [reportStatus, setReportStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!videoId) return;
    let active = true;
    setLoading(true);
    setError(null);
    videosApi
      .getVideoDetail(videoId)
      .then((res) => {
        if (active) setVideo(res);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load this video.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [videoId]);

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!video) return;
    try {
      await videosApi.submitReport(
        {
          videoId: video.videoId,
          channelId: video.channelId,
          videoTitle: video.title,
          reason: reportReason,
          details: reportDetails.trim() || undefined,
        },
        { userId: user?.id, userEmail: user?.email ?? undefined },
      );
      setReportStatus("Report submitted for moderator review.");
      setReportDetails("");
    } catch (err) {
      setReportStatus(err instanceof Error ? err.message : "Failed to submit report.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/videos"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Video Discovery
        </Link>
      </div>

      {loading ? (
        <Card className="flex items-center justify-center py-20 text-sm text-muted-foreground">
          <Loader2 className="me-2.5 h-5 w-5 animate-spin text-emerald-brand dark:text-gold" />
          Loading video player and metadata...
        </Card>
      ) : error || !video ? (
        <Card className="border-destructive/40 bg-destructive/5 p-6">
          <div className="flex items-center gap-2 text-sm text-destructive">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>{error || "Video unavailable."}</span>
          </div>
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Official YouTube Embedded Player */}
          <Card className="overflow-hidden border-border bg-black p-0 shadow-editorial dark:shadow-editorial-dark">
            <div className="aspect-video w-full">
              <iframe
                src={video.embedUrl}
                title={video.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </Card>

          {/* Metadata & Safety Card */}
          <Card className="space-y-4 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {video.verificationStatus === "approved_channel" ? (
                    <Badge variant="success">
                      <ShieldCheck className="me-1 h-3 w-3" />
                      Approved Channel
                    </Badge>
                  ) : video.verificationStatus === "approved_video" ? (
                    <Badge variant="success">
                      <CheckCircle2 className="me-1 h-3 w-3" />
                      Approved Video
                    </Badge>
                  ) : (
                    <Badge variant="neutral">
                      <ShieldAlert className="me-1 h-3 w-3" />
                      Unverified Channel
                    </Badge>
                  )}
                  {video.category && <Badge variant="gold">{video.category}</Badge>}
                </div>
                <h1 className="text-xl font-semibold text-foreground sm:text-2xl">
                  {video.title}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{video.channelTitle}</span>
                  {video.viewCount !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {video.viewCount.toLocaleString()} views
                    </span>
                  )}
                  {video.publishedAt && (
                    <span>Published {new Date(video.publishedAt).toLocaleDateString()}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={video.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
                >
                  <span>Watch on YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setReportOpen((v) => !v)}
                >
                  <Flag className="me-1.5 h-3.5 w-3.5" />
                  Report Content
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-emerald-brand/25 bg-emerald-brand/5 px-3.5 py-2.5 text-xs text-foreground dark:border-gold/25 dark:bg-gold/5">
              {video.safetyNote}
            </div>

            {reportOpen && (
              <form
                onSubmit={handleReport}
                className="space-y-3 rounded-xl border border-border bg-muted/30 p-4"
              >
                <h2 className="text-sm font-semibold text-foreground">Report This Video</h2>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
                >
                  <option>Misleading or unverified religious claim</option>
                  <option>Off-topic or non-educational content</option>
                  <option>Inappropriate audio/visual content</option>
                  <option>Spam or clickbait</option>
                </select>
                <textarea
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  rows={2}
                  placeholder="Optional details for moderators..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm"
                />
                {reportStatus && (
                  <p className="text-xs font-medium text-emerald-brand dark:text-gold">
                    {reportStatus}
                  </p>
                )}
                <Button type="submit" size="sm">
                  Submit Report
                </Button>
              </form>
            )}

            {video.description && (
              <div className="border-t border-border/60 pt-4">
                <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Video Description
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
                  {video.description}
                </p>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
