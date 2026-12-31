import { NextRequest, NextResponse } from "next/server";
import { getYouTubeVideoDetail } from "@/lib/server/youtube";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ videoId: string }> },
) {
  const { videoId } = await context.params;
  try {
    const detail = await getYouTubeVideoDetail(videoId);
    return NextResponse.json(detail);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Video not found.";
    return NextResponse.json(
      { error: { code: "VIDEO_NOT_FOUND", message } },
      { status: 404 },
    );
  }
}
