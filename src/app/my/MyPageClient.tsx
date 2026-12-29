"use client";

import InfoPage from "@/components/InfoPage";
import MyCards from "@/components/MyCards";
import { useEnUi } from "@/lib/uiLang";

export default function MyPageClient() {
  const en = useEnUi();
  return (
    <InfoPage
      en={en}
      title={en ? "My cards" : "내 카드뉴스"}
      lead={
        en
          ? "Cards made in this browser. Tap one to reopen it in the preview, change the design, or download it again."
          : "이 브라우저에서 만든 카드뉴스입니다. 누르면 미리보기로 열려 디자인을 바꾸거나 다시 내려받을 수 있습니다."
      }
    >
      <MyCards />
    </InfoPage>
  );
}
