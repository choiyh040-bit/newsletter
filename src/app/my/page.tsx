import type { Metadata } from "next";
import MyPageClient from "./MyPageClient";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `내 카드뉴스 · ${SITE_NAME}`,
  description: "이 브라우저에서 만든 카드뉴스를 다시 열어 봅니다.",
  // 사람마다 내용이 다른(브라우저에만 있는) 페이지라 검색에 올리지 않는다.
  robots: { index: false },
};

export default function MyPage() {
  return <MyPageClient />;
}
