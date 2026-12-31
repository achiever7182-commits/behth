import { NextRequest, NextResponse } from "next/server";
import { searchYouTubeVideos } from "@/lib/server/youtube";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");

  try {
    const result = await searchYouTubeVideos({
      q: "",
      category,
      maxResults: 12,
      policy: "label_unverified",
    });
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load curated videos.";
    return NextResponse.json(
      { error: { code: "YOUTUBE_API_ERROR", message } },
      { status: 502 },
    );
  }
}
