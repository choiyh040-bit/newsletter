"use client";

import { useEffect, useState } from "react";

/**
 * 화면 언어. 결과 언어(`lib/lang.ts`)와 따로다.
 * 언어 링크로 직접 고른 값은 `lang_pref` 쿠키에 남고(proxy.ts), 영어 홈에
 * 들어오면 그 값을 en 으로 적어 둔다(EnHome). 미리보기·내 카드뉴스처럼
 * 주소에 언어가 없는 화면은 이 쿠키로 영어 UI 를 그린다.
 */
export function useEnUi(): boolean {
  const [en, setEn] = useState(false);
  useEffect(() => {
    setEn(/(?:^|;\s*)lang_pref=en(?:;|$)/.test(document.cookie));
  }, []);
  return en;
}
