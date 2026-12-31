import { NextResponse } from "next/server";
import { VIDEO_CATEGORIES } from "@/lib/server/youtube";

export async function GET() {
  return NextResponse.json(VIDEO_CATEGORIES);
}
