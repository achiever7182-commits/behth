import { NextResponse } from "next/server";

export async function GET() {
  const configured = Boolean(
    process.env.YOUTUBE_API_KEY?.trim() &&
      process.env.YOUTUBE_API_KEY?.trim() !== "<PASTE_YOUTUBE_API_KEY_HERE>",
  );
  return NextResponse.json({
    isAdmin: false,
    youtubeConfigured: configured,
    defaultModerationPolicy: "label_unverified",
  });
}
