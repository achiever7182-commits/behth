import { NextRequest, NextResponse } from "next/server";
import { searchYouTubeVideos } from "@/lib/server/youtube";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const category = searchParams.get("category");
  const pageToken = searchParams.get("page_token");
  const maxResults = Number(searchParams.get("max_results") ?? "12") || 12;
  const policy = searchParams.get("policy") === "approved_only" ? "approved_only" : "label_unverified";

  try {
    const result = await searchYouTubeVideos({
      q,
      category,
      pageToken,
      maxResults,
      policy,
    });
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to search YouTube videos.";
    return NextResponse.json(
      { error: { code: "YOUTUBE_API_ERROR", message } },
      { status: 502 },
    );
  }
}
