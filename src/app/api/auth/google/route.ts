import { NextRequest, NextResponse } from "next/server";

import {
  resolveOAuthLocale,
  resolveOAuthNextPath,
} from "@/lib/auth/oauth";
import { createClient } from "@/lib/supabase/server";

type OAuthIntent = "signin" | "signup";

function resolveIntent(value: string | null): OAuthIntent {
  return value === "signup" ? "signup" : "signin";
}

function getRequestOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto");

  if (
    forwardedHost &&
    /^[a-z0-9.-]+(?::\d+)?$/i.test(forwardedHost)
  ) {
    const protocol = forwardedProto === "http" ? "http" : "https";
    return `${protocol}://${forwardedHost}`;
  }

  return request.nextUrl.origin;
}

function createErrorRedirect(
  request: NextRequest,
  locale: string,
  intent: OAuthIntent,
  errorCode: string
) {
  const pathname = intent === "signup" ? "signup" : "login";
  const url = new URL(`/${locale}/${pathname}`, getRequestOrigin(request));
  url.searchParams.set("oauthError", errorCode);
  return NextResponse.redirect(url);
}

async function isGoogleProviderEnabled(): Promise<boolean> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !publishableKey) {
    return false;
  }

  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: {
        apikey: publishableKey,
      },
      cache: "no-store",
    });
    if (!response.ok) {
      return false;
    }

    const settings = (await response.json()) as {
      external?: { google?: boolean };
    };
    return settings.external?.google === true;
  } catch (error) {
    console.error("Google OAuth 공급자 설정 확인 실패", {
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return false;
  }
}

export async function GET(request: NextRequest) {
  const locale = resolveOAuthLocale(request.nextUrl.searchParams.get("locale"));
  const intent = resolveIntent(request.nextUrl.searchParams.get("intent"));
  const nextPath = resolveOAuthNextPath(
    locale,
    request.nextUrl.searchParams.get("next")
  );
  const origin = getRequestOrigin(request);
  const callbackUrl = new URL("/api/auth/callback", origin);
  callbackUrl.searchParams.set("provider", "google");
  callbackUrl.searchParams.set("locale", locale);
  callbackUrl.searchParams.set("intent", intent);
  callbackUrl.searchParams.set("next", nextPath);

  if (!(await isGoogleProviderEnabled())) {
    return createErrorRedirect(request, locale, intent, "start");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: callbackUrl.toString(),
      skipBrowserRedirect: true,
      queryParams: {
        prompt: "select_account",
      },
    },
  });

  if (error || !data.url) {
    console.error("Google OAuth 시작 실패", {
      message: error?.message || "Missing provider redirect URL",
    });
    return createErrorRedirect(request, locale, intent, "start");
  }

  return NextResponse.redirect(data.url);
}
