import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/**
 * 사이트 지도. 구글 서치 콘솔·네이버 서치어드바이저에 이 주소(/sitemap.xml)를 등록한다(2026-11-11).
 * 사람마다 내용이 다른 화면(미리보기·생성 중·내 카드뉴스)은 넣지 않는다(`robots.ts` 에서도 막는다).
 */
const PAGES: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly"; en?: string }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly", en: "/en" },
  { path: "/guide", priority: 0.8, changeFrequency: "monthly", en: "/en/guide" },
  { path: "/about", priority: 0.7, changeFrequency: "monthly", en: "/en/about" },
  { path: "/feedback", priority: 0.5, changeFrequency: "weekly" },
  { path: "/privacy", priority: 0.3, changeFrequency: "yearly", en: "/en/privacy" },
  { path: "/terms", priority: 0.3, changeFrequency: "yearly" },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  const url = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;
  return PAGES.flatMap((p) => {
    const alternates = p.en
      ? { languages: { ko: url(p.path), en: url(p.en), "x-default": url(p.path) } }
      : undefined;
    const entry = { lastModified, changeFrequency: p.changeFrequency, priority: p.priority, ...(alternates ? { alternates } : {}) };
    return p.en
      ? [{ url: url(p.path), ...entry }, { url: url(p.en), ...entry, priority: Math.max(p.priority - 0.1, 0.1) }]
      : [{ url: url(p.path), ...entry }];
  });
}
