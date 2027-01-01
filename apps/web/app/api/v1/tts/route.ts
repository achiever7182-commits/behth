import { NextRequest, NextResponse } from "next/server";

// Default ElevenLabs calm voice ("George" — clear, measured narration)
const DEFAULT_VOICE_ID = "JBFqnCBsd6RMkjVDRZzb";

/**
 * Server-side ElevenLabs Text-to-Speech endpoint strictly for English
 * research summaries. NEVER used to synthesize Quran recitation audio.
 */
export async function POST(request: NextRequest) {
  const apiKey = (process.env.ELEVENLABS_API_KEY ?? "").trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: { code: "TTS_NOT_CONFIGURED", message: "ElevenLabs API key is not configured." } },
      { status: 503 },
    );
  }

  let body: { text?: string } = {};
  try {
    body = (await request.json()) as { text?: string };
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_JSON", message: "Invalid JSON request body." } },
      { status: 400 },
    );
  }

  const text = (body.text ?? "").trim().slice(0, 1200);
  if (!text) {
    return NextResponse.json(
      { error: { code: "EMPTY_TEXT", message: "Text is required for audio synthesis." } },
      { status: 400 },
    );
  }

  try {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${DEFAULT_VOICE_ID}`, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({
        text,
        model_id: "eleven_multilingual_v2",
      }),
    });

    if (!res.ok) {
      return NextResponse.json(
        {
          error: {
            code: "ELEVENLABS_ERROR",
            message: `ElevenLabs returned status ${res.status}.`,
          },
        },
        { status: 502 },
      );
    }

    const audioBuffer = await res.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: { code: "TTS_FAILED", message: "Unable to reach ElevenLabs TTS service." } },
      { status: 502 },
    );
  }
}
