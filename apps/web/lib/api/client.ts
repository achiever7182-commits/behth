import type { ApiHealthResponse, ApiStatusResponse } from "@islamic-ai/shared-types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function fetchApiHealth(): Promise<ApiHealthResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiHealthResponse;
  } catch {
    return null;
  }
}

export async function fetchApiStatus(): Promise<ApiStatusResponse | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/status`, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiStatusResponse;
  } catch {
    return null;
  }
}
