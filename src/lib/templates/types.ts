import type { ComponentType } from "react";
import type { CardNews, CardSlide } from "../cardnews";

/**
 * 카드 템플릿의 두 축.
 *
 * 디자인을 하나하나 별개로 두면 늘어날수록 관리가 안 된다. 실제로 갈리는
 * 지점은 "배경을 무엇으로 채우는가"와 "어떤 계열 글꼴을 쓰는가" 둘이라,
 * 그 둘을 축으로 두고 나머지는 템플릿 안에서 처리한다.
 */

/**
 * 배경을 무엇으로 채우는지.
 *
 * - `color`: 단색이나 그라데이션만 쓴다. 사진 없이 완결된다.
 * - `photo`: 사진 위에 글씨를 얹는다. 사진이 없으면 성립하지 않는다.
 *
 * 사진형은 글자에 테두리나 그늘을 넣는데, 그건 사진이 복잡해서 생긴 장치다.
 * 같은 처리를 단색 배경에 쓰면 근거 없이 요란해지므로 섞지 않는다.
 */
export type BackgroundKind = "color" | "photo";

/**
 * 고딕은 원티드산스, 명조는 마루 부리, 손글씨는 개구를 쓴다.
 *
 * 명조는 처음에 나눔명조였다. 2026-10-15 사용자가 바꾸자고 했다. 열린명조가
 * 먼저 후보였지만 웹 임베딩·형식 변환이 제한된다는 안내가 있어 넣지 않았고,
 * 나눔과 같은 OFL 인 마루 부리로 정했다.
 */
export type FontKind = "sans" | "serif" | "hand";

export const FONT_STACK: Record<FontKind, string> = {
  sans: "'Wanted Sans', -apple-system, BlinkMacSystemFont, sans-serif",
  serif: "'Maru Buri', serif",
  // 손글씨(개구). 개구에 없는 드문 글자는 Hand Fallback(나눔손글씨 펜)이 채운다.
  hand: "'Gaegu', 'Hand Fallback', 'Wanted Sans', sans-serif",
};

/**
 * 한 템플릿 안에서 고를 수 있는 색 조합.
 *
 * "검정 + 핑크"와 "검정 + 형광 그린"은 서로 다른 디자인이 아니라 같은 디자인의
 * 다른 색이다. 이런 것까지 템플릿으로 하나씩 만들면 목록이 금세 색 견본으로
 * 뒤덮인다. 그래서 디자인(레이아웃)과 색을 따로 떼어, 색만 다른 것은 여기서
 * 고르게 한다.
 *
 * 새 조합을 넣는 일은 `variants.ts` 배열에 한 줄을 더하는 것이 전부다.
 */
export interface TemplateVariant {
  id: string;
  /** 선택 버튼에 보이는 이름 (예: "검정 · 핫핑크") */
  name: string;
  /** 영어 화면용 이름 */
  nameEn?: string;
  /** 카드 바탕색 (#rrggbb). 어두운 색이 아니어도 된다. */
  base: string;
  /** 포인트 한 색 (#rrggbb). 바탕 위에서 혼자 튀는 역할을 한다. */
  neon: string;
}

/**
 * 글 덩어리를 어느 쪽에 붙일지.
 *
 * 사진이 없는 카드에서는 정렬이 장식이 아니라 기능이다. 중앙 정렬은 줄마다
 * 왼쪽 끝이 움직여서, 서너 줄만 넘어가도 눈이 돌아올 지점을 잃는다. 그래서
 * **기본은 좌측**이고, 짧고 단정적인 세트에서만 사람이 중앙으로 바꾼다.
 *
 * 우측 정렬은 넣지 않았다. 한글에서 우측 정렬은 너무 센 제스처라 본문에
 * 쓰면 읽기가 확 나빠진다. 필요해지면 그때 한 줄짜리 전용으로 연다.
 */
export type TextAlign = "left" | "center";

export const DEFAULT_ALIGN: TextAlign = "left";

export const ALIGN_LABEL: Record<TextAlign, string> = {
  left: "좌측",
  center: "중앙",
};

export const ALIGN_LABEL_EN: Record<TextAlign, string> = {
  left: "Left",
  center: "Center",
};

/**
 * 고를 수 있는 서체. 처음엔 명조를 별도 템플릿("… · 명조")으로 두었는데, 배치는 같고 서체만 다른 것이라
 * 정렬처럼 **고르는 값**으로 바꿨다(2026-10-30 사용자: "명조는 처음부터 옵션으로 넣고 싶었다").
 */
export type CardFont = "sans" | "serif";

export const DEFAULT_FONT: CardFont = "sans";

export const FONT_LABEL: Record<CardFont, string> = {
  sans: "고딕",
  serif: "명조",
};

export const FONT_LABEL_EN: Record<CardFont, string> = {
  sans: "Sans",
  serif: "Serif",
};

/** 카드 한 장을 그릴 때 템플릿이 받는 값. */
export interface TemplateProps {
  slide: CardSlide;
  /** 세트 전체를 관통하는 포인트 컬러 (#rrggbb) */
  accent: string;
  total: number;
  source: CardNews["source"];
  /**
   * 배경 사진. `background`가 `"photo"`인 템플릿에서만 쓴다.
   * 그 장의 사진. 못 찾았으면 null 이다.
   */
  photo: TemplatePhoto | null;
  /**
   * 고른 색 조합. `variants` 를 가진 템플릿에서만 쓴다.
   * 색 조합이 없는 템플릿은 항상 null 이고 `accent` 만 본다.
   */
  variant: TemplateVariant | null;
  /** 글 정렬. `alignable` 이 아닌 템플릿은 무시한다. */
  align: TextAlign;
  /** 서체. `serifable` 이 아닌 템플릿은 무시한다. */
  font?: CardFont;
}

export interface TemplatePhoto {
  url: string;
  credit: string;
  license?: string;
  /** 어디서 왔는지. "upload" 면 직접 올린 사진이라 표기를 붙이지 않는다. */
  source?: "Pixabay" | "Unsplash" | "Wikimedia Commons" | "upload";
}

export interface Template {
  id: string;
  /** 화면의 선택 버튼에 보이는 이름 */
  name: string;
  /** 영어 화면용 이름 */
  nameEn?: string;
  /** 어떤 느낌인지 한 줄 */
  description: string;
  /** 영어 화면용 설명 */
  descriptionEn?: string;
  background: BackgroundKind;
  font: FontKind;
  Render: ComponentType<TemplateProps>;
  /**
   * 고를 수 있는 색 조합. 없으면 기사에서 뽑은 `accent` 를 그대로 쓴다는 뜻이다.
   * 첫 항목이 기본값이므로 순서가 의미를 갖는다.
   */
  variants?: readonly TemplateVariant[];
  /**
   * 정렬을 고를 수 있는 템플릿인지.
   *
   * 모든 템플릿에 열지 않는다. `GradientCenter` 는 중앙 정렬이 그 디자인의
   * 정체성이라, 바꾸면 다른 템플릿이 되어 버린다.
   */
  alignable?: boolean;
  /**
   * 사진을 표지에만 쓰는 사진 템플릿(검정 · 번호 정리). 캡션 끝 사진 출처에 화면에 안 나온
   * 상세 장 사진까지 적지 않게 한다.
   */
  coverPhotoOnly?: boolean;
  /** 서체(고딕/명조)를 고를 수 있는 템플릿인지. */
  serifable?: boolean;
}
