/**
 * 카드뉴스 결과 언어. 화면 언어가 아니라 **만들어지는 카드·캡션의 언어**다.
 *
 * 외국인 장벽은 화면 번역이 아니라 결과가 한국어뿐이라는 것이었다(DEVLOG
 * 2026-11-11). 그래서 언어를 고르면 자료 검색 기준과 생성 프롬프트가 함께
 * 바뀐다(`/api/research`, `/api/generate`). 영어 화면은 `/en` 이 따로 있다.
 */
export const LANGS = [
  { id: "ko", name: "한국어" },
  { id: "en", name: "English" },
] as const;

export type LangId = (typeof LANGS)[number]["id"];

export const DEFAULT_LANG: LangId = "ko";

export function isLang(value: unknown): value is LangId {
  return LANGS.some((l) => l.id === value);
}
