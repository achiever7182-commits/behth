"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from "lucide-react";
import type { ReciterItem, VerseItem } from "@/lib/api/quran";
import { cn } from "@/lib/utils";

interface AudioPlayerBarProps {
  activeVerse: VerseItem | null;
  surahName: string;
  reciters: ReciterItem[];
  selectedReciter: string;
  onChangeReciter: (key: string) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  continuous: boolean;
  onToggleContinuous: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function AudioPlayerBar({
  activeVerse,
  surahName,
  reciters,
  selectedReciter,
  onChangeReciter,
  onPrev,
  onNext,
  onClose,
  continuous,
  onToggleContinuous,
}: AudioPlayerBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [repeatOne, setRepeatOne] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioUrl = activeVerse?.audio?.audio_url ?? null;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeVerse) return;

    setError(null);
    setCurrentTime(0);
    setDuration(0);

    if (!audioUrl) {
      setLoading(false);
      setPlaying(false);
      setError("Audio is unavailable for this Ayah.");
      return;
    }

    setLoading(true);
    audio.src = audioUrl;
    audio.playbackRate = speed;
    audio
      .play()
      .then(() => {
        setPlaying(true);
        setLoading(false);
      })
      .catch(() => {
        setPlaying(false);
        setLoading(false);
        setError("Tap Play to start recitation or check network connectivity.");
      });
  }, [activeVerse, audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  if (!activeVerse) return null;

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      setError(null);
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => setError("Unable to play audio stream. Please try again."));
    }
  };

  const handleEnded = () => {
    if (repeatOne && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play();
      return;
    }
    if (continuous) {
      onNext();
    } else {
      setPlaying(false);
    }
  };

  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className="fixed bottom-0 inset-x-0 z-40 border-t border-gold/30 bg-emerald-deep/95 text-ivory backdrop-blur-md shadow-2xl"
      role="region"
      aria-label="Quran audio player"
    >
      <audio
        ref={audioRef}
        preload="none"
        onLoadStart={() => setLoading(true)}
        onCanPlay={() => setLoading(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={handleEnded}
        onError={() => {
          setLoading(false);
          setPlaying(false);
          setError("Audio stream failed to load. Please retry or switch reciter.");
        }}
      />

      {/* Progress bar */}
      <div className="h-1 w-full bg-ivory/15">
        <div
          className="h-full bg-gold transition-all duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Track info */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold">
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-ivory">
              {surahName} · Ayah {activeVerse.ayah_number} ({activeVerse.verse_key})
            </p>
            <p className="truncate text-[11px] text-ivory/70">
              {error ? (
                <span className="inline-flex items-center gap-1 text-gold">
                  <AlertCircle className="h-3 w-3" /> {error}
                </span>
              ) : (
                <>
                  {activeVerse.audio?.reciter_name ?? "Reciter"} · {formatTime(currentTime)} /{" "}
                  {formatTime(duration)}
                </>
              )}
            </p>
          </div>
        </div>

        {/* Playback controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous Ayah"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-ivory/10"
          >
            <SkipBack className="h-4 w-4 rtl:scale-x-[-1]" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            disabled={loading && !error}
            aria-label={playing ? "Pause recitation" : "Play recitation"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gold text-emerald-deep shadow-sm hover:bg-gold/90 disabled:opacity-70"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : playing ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 ms-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next Ayah"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-ivory/10"
          >
            <SkipForward className="h-4 w-4 rtl:scale-x-[-1]" />
          </button>

          <button
            type="button"
            onClick={() => setRepeatOne((v) => !v)}
            aria-label="Repeat Ayah"
            title="Repeat current Ayah"
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors",
              repeatOne ? "bg-gold/25 text-gold" : "text-ivory/75 hover:bg-ivory/10",
            )}
          >
            <Repeat className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onToggleContinuous}
            className={cn(
              "hidden rounded-md border px-2 py-1 text-[10px] font-medium sm:inline-flex",
              continuous
                ? "border-gold/60 bg-gold/20 text-gold"
                : "border-ivory/20 text-ivory/70 hover:bg-ivory/10",
            )}
          >
            Auto-next
          </button>
        </div>

        {/* Reciter & Speed */}
        <div className="flex items-center gap-2">
          <select
            value={selectedReciter}
            onChange={(e) => onChangeReciter(e.target.value)}
            aria-label="Select reciter"
            className="h-8 rounded-lg border border-ivory/20 bg-emerald-brand px-2 text-[11px] text-ivory focus:outline-none"
          >
            {reciters.map((r) => (
              <option key={r.external_key} value={r.external_key}>
                {r.name}
              </option>
            ))}
          </select>

          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="Playback speed"
            className="hidden h-8 rounded-lg border border-ivory/20 bg-emerald-brand px-2 text-[11px] text-ivory focus:outline-none sm:block"
          >
            <option value={0.75}>0.75x</option>
            <option value={1}>1x</option>
            <option value={1.25}>1.25x</option>
            <option value={1.5}>1.5x</option>
          </select>

          <button
            type="button"
            onClick={() => {
              audioRef.current?.pause();
              setPlaying(false);
              onClose();
            }}
            aria-label="Close audio player"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ivory/75 hover:bg-ivory/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
