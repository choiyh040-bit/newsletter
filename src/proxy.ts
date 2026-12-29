import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * 브라우저 언어 기반 자동 언어 전환.
 *
 * 한국어 홈(`/`)에 처음 들어온 방문자의 브라우저 언어가 한국어가 아니면
 * 영어 홈(`/en`)으로 보낸다. 사용자가 직접 언어를 고른 경우(언어 링크가
 * `?lang=ko` / `?lang=en` 으로 들어온다)는 쿠키에 기억해 자동 전환이
 * 덮지 않는다. 검색엔진 크롤러는 리다이렉트하지 않는다(SEO 보호 —
 * 한국어 홈과 영어 홈이 각각 색인돼야 한다).
 */
const COOKIE = "lang_pref";
const CRAWLER =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|twitterbot|linkedinbot|whatsapp|telegram|discordbot|kakaotalk-scrap|naver|daum/i;

export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // 직접 고른 언어: 쿠키에 기억하고 주소에서 표시를 지운다.
  const chosen = searchParams.get("lang");
  if (chosen === "ko" || chosen === "en") {
    const url = request.nextUrl.clone();
    url.searchParams.delete("lang");
    const response = NextResponse.redirect(url);
    response.cookies.set(COOKIE, chosen, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return response;
  }

  if (pathname !== "/") return NextResponse.next();

  const pref = request.cookies.get(COOKIE)?.value;
  if (pref === "ko") return NextResponse.next();
  if (pref === "en") {
    return NextResponse.redirect(new URL("/en", request.url));
  }

  const ua = request.headers.get("user-agent") ?? "";
  if (CRAWLER.test(ua)) return NextResponse.next();

  const accept = request.headers.get("accept-language");
  if (!accept) return NextResponse.next();
  const first = accept.split(",")[0]?.trim().toLowerCase() ?? "";
  if (first.startsWith("ko")) return NextResponse.next();

  return NextResponse.redirect(new URL("/en", request.url));
}

export const config = {
  matcher: ["/", "/en"],
};
