import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

interface CookieToSet {
  name: string;
  value: string;
  options: CookieOptions;
}

const PUBLIC_PATHS = ["/intro", "/login", "/signup"];

function isPublicPath(pathname: string): boolean {
  if (pathname.startsWith("/api/")) return true;
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  let user = null;
  if (url && anonKey) {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    });

    const { data } = await supabase.auth.getUser();
    user = data.user;
  }

  const { pathname } = request.nextUrl;
  const introSeen = request.cookies.get("islamic_ai_intro_seen")?.value === "1";
  const isDemoMode = request.cookies.get("islamic_ai_demo")?.value === "1";

  if (!user && !isDemoMode && !isPublicPath(pathname)) {
    const targetUrl = request.nextUrl.clone();

    if (!introSeen) {
      targetUrl.pathname = "/intro";
      if (pathname !== "/") {
        targetUrl.searchParams.set("next", pathname);
      } else {
        targetUrl.search = "";
      }
      return NextResponse.redirect(targetUrl);
    }

    targetUrl.pathname = "/login";
    if (pathname !== "/") {
      targetUrl.searchParams.set("next", pathname);
    } else {
      targetUrl.search = "";
    }
    return NextResponse.redirect(targetUrl);
  }

  if (user && (pathname === "/login" || pathname === "/signup")) {
    const targetUrl = request.nextUrl.clone();
    targetUrl.pathname = "/";
    targetUrl.search = "";
    return NextResponse.redirect(targetUrl);
  }

  return response;
}
