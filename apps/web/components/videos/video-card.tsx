"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  Play,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { VideoItem } from "@/lib/api/videos";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface VideoCardProps {
  video: VideoItem;
  isAdmin?: boolean;
  onReport?: (video: VideoItem) => void;
  onApproveChannel?: (video: VideoItem) => void;
  onBlockChannel?: (video: VideoItem) => void;
  onBlockVideo?: (video: VideoItem) => void;
}

function formatViews(count: number | null): string | null {
  if (count === null) return null;
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}M views`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}K views`;
  return `${count} views`;
}

export function VideoCard({
  video,
  isAdmin = false,
  onReport,
  onApproveChannel,
  onBlockChannel,
  onBlockVideo,
}: VideoCardProps) {
  const viewsText = formatViews(video.viewCount);
  const dateText = video.publishedAt
    ? new Date(video.publishedAt).toLocaleDateString()
    : null;

  return (
    <Card className="group flex flex-col overflow-hidden border-border/80 bg-card shadow-editorial transition-all hover:border-gold/50 dark:shadow-editorial-dark">
      {/* Thumbnail */}
      <Link
        href={`/videos/${encodeURIComponent(video.videoId)}`}
        className="relative block aspect-video w-full overflow-hidden bg-muted"
      >
        {video.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={video.thumbnailUrl}
            alt={video.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <Play className="h-10 w-10" />
          </div>
        )}
        {video.duration && (
          <span className="absolute bottom-2 end-2 inline-flex items-center gap-1 rounded-md bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white">
            <Clock className="h-3 w-3" />
            {video.duration}
          </span>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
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

          <Link
            href={`/videos/${encodeURIComponent(video.videoId)}`}
            className="line-clamp-2 block text-sm font-semibold leading-snug text-foreground hover:text-emerald-brand dark:hover:text-gold"
          >
            {video.title}
          </Link>

          <p className="truncate text-xs font-medium text-muted-foreground">
            {video.channelTitle}
          </p>
        </div>

        <div className="mt-3 space-y-2 border-t border-border/60 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-3">
              {viewsText && (
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {viewsText}
                </span>
              )}
              {dateText && <span>{dateText}</span>}
            </div>
            {onReport && (
              <button
                type="button"
                onClick={() => onReport(video)}
                className="inline-flex items-center gap-1 text-muted-foreground hover:text-destructive"
                title="Report inappropriate or misleading content"
              >
                <Flag className="h-3 w-3" />
                <span>Report</span>
              </button>
            )}
          </div>

          {isAdmin && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              {onApproveChannel && video.verificationStatus === "unverified" && (
                <Button
                  size="sm"
                  variant="secondary"
                  className="h-7 px-2 text-[11px]"
                  onClick={() => onApproveChannel(video)}
                >
                  Approve Channel
                </Button>
              )}
              {onBlockChannel && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-[11px] text-destructive hover:text-destructive"
                  onClick={() => onBlockChannel(video)}
                >
                  Block Channel
                </Button>
              )}
              {onBlockVideo && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-[11px] text-destructive hover:text-destructive"
                  onClick={() => onBlockVideo(video)}
                >
                  Block Video
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
