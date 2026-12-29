"use client";

import { useSyncExternalStore } from "react";
import { normalizeCardNews, type CardNews } from "./cardnews";
import { isHexColor } from "./templates/color";
import type { CardFont, TextAlign } from "./templates/types";
import { isTone, type ToneId } from "./tone";
import { isLang, type LangId } from "./lang";

/**
 * 생성한 카드뉴스를 브라우저에 보관한다.
 *
 * sessionStorage 를 쓰던 때는 새로고침 한 번에 결과가 사라졌다. 20~40초를
 * 들여 만든 것이 탭을 잘못 닫으면 없어지니, localStorage 로 옮겨 브라우저를
 * 껐다 켜도 남게 했다.
 *
 * 서버에 저장하지 않으므로 다른 기기나 다른 사람과는 공유되지 않는다.
 * 링크 공유가 필요해지면 그때는 데이터베이스가 필요하다.
 */

const KEY = "cardNewsHistory";

/** 보관할 최대 개수. 한 건이 대략 2~4KB 라 넉넉하다. */
export const MAX_ENTRIES = 20;

export interface CardNewsEntry {
  id: string;
  keyword: string;
  createdAt: string;
  data: CardNews;
  /** 고른 카드 템플릿. 없으면 기본 템플릿으로 본다. */
  templateId?: string;
  /**
   * 고른 색 조합. 색 조합을 가진 템플릿에서만 의미가 있다.
   *
   * 템플릿과 한 칸에 묶지 않고 따로 둔다. 템플릿을 바꿨다가 되돌아왔을 때
   * 고르던 색이 그대로 있는 편이 자연스럽기 때문이다.
   */
  variantId?: string;
  /** 고른 정렬. 없으면 좌측으로 본다. */
  align?: TextAlign;
  /** 고른 서체(고딕/명조). 없으면 템플릿 id 로 판단한다(`fontFor`). */
  font?: CardFont;
  /** 만들 때 고른 말투. 저장할 때 디자인 선택과 함께 들어간다(`saveCardNews`). 미리보기가 홍보형인지 볼 때 쓴다. */
  tone?: ToneId;
  /** 만들 때 고른 결과 언어. */
  lang?: LangId;
  /**
   * 사용자가 직접 고른 강조색. **템플릿 id 별로** 둔다.
   * 있으면 색 조합의 강조색을 덮는다(바탕은 색 조합 그대로).
   */
  customAccents?: Record<string, string>;
}

// ─── 저장소 읽고 쓰기 ────────────────────────────────────────────────────────

/**
 * localStorage 는 시크릿 창이나 사이트 데이터 차단 상태에서 접근만 해도
 * 예외를 던진다. 그런 환경에서도 생성 자체는 되어야 하므로 실패를 삼키고
 * 빈 목록으로 둔다.
 */
function readRaw(): string {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

/**
 * 목록을 저장한다. 공간이 모자라면 **`keepId` 가 아닌 것 중 가장 오래된 결과부터** 빼고 다시 시도한다.
 *
 * 직접 올린 사진은 한 장에 300~400KB 라 저장소(보통 5MB)가 찰 수 있다. 전에는 차면 저장이 조용히
 * 실패해서 **방금 만든 결과가 목록에 없었다.** 오래된 것을 밀어내는 편이 낫다(2026-10-17).
 * 저장이 아예 막힌 환경(시크릿 창 등)이면 끝까지 실패하고 화면만 그대로 둔다.
 */
function writeHistory(entries: CardNewsEntry[], keepId?: string): void {
  let list = entries;
  for (;;) {
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
      return;
    } catch {
      let drop = -1;
      for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].id !== keepId) {
          drop = i;
          break;
        }
      }
      if (drop < 0) return;
      list = list.filter((_, i) => i !== drop);
    }
  }
}

function parseHistory(raw: string): CardNewsEntry[] {
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is CardNewsEntry =>
          typeof entry === "object" &&
          entry !== null &&
          typeof entry.id === "string" &&
          typeof entry.data === "object" &&
          entry.data !== null
      )
      .flatMap((entry) => {
        // 강조 기능이 생기기 전에 저장한 결과는 줄이 그냥 문자열이다.
        // 꺼낼 때 한 번 더 정리해서 지금 형식으로 맞춘다. 정리조차 되지 않는
        // 것은 애초에 그릴 수 없는 값이므로 목록에서 뺀다.
        try {
          return [{ ...entry, data: normalizeCardNews(entry.data) }];
        } catch {
          return [];
        }
      });
  } catch {
    return [];
  }
}

// ─── 변경 알림 ───────────────────────────────────────────────────────────────

const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // 다른 탭에서 생성하거나 지운 것도 반영한다.
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === DESIGN_KEY || e.key === null) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * useSyncExternalStore 는 값이 그대로면 매번 같은 객체를 돌려받아야 한다.
 * JSON.parse 는 호출할 때마다 새 배열을 만들기 때문에 원본 문자열이 같으면
 * 앞서 만든 결과를 재사용한다.
 */
let cache: { raw: string; value: CardNewsEntry[] } | null = null;

function getSnapshot(): CardNewsEntry[] {
  const raw = readRaw();
  if (!cache || cache.raw !== raw) {
    cache = { raw, value: parseHistory(raw) };
  }
  return cache.value;
}

const EMPTY: CardNewsEntry[] = [];

/** 서버에서는 localStorage 를 읽을 수 없으므로 빈 목록으로 그린다. */
const getServerSnapshot = () => EMPTY;

// ─── 마지막에 고른 디자인 ────────────────────────────────────────────────────

/**
 * 다음 생성에 쓸 디자인. 홈에서 고르거나 미리보기에서 바꾼 것을 기억한다.
 *
 * 결과마다 붙는 선택(`CardNewsEntry.templateId` 등)과 따로 둔다. 결과의 선택은
 * 그 결과를 다시 열 때 쓰고, 이것은 **새로 만들 때** 쓴다. 늘 같은 디자인을
 * 쓰는 사람이 매번 다시 고르지 않게 하려는 것이다.
 */
const DESIGN_KEY = "cardNewsDesign";

export interface DesignChoice {
  templateId?: string;
  variantId?: string;
  align?: TextAlign;
  font?: CardFont;
  customAccents?: Record<string, string>;
  /** 글의 말투(`lib/tone.ts`). 디자인은 아니지만 "다음에 만들 때 쓸 선택"이라 함께 둔다. */
  tone?: ToneId;
  /** 결과 언어(`lib/lang.ts`). 말투와 같은 이유로 함께 둔다. */
  lang?: LangId;
}

/** 저장된 값에서 올바른 색만 남긴다. 손으로 고친 저장값이 화면을 깨지 않게. */
function cleanAccents(value: unknown): Record<string, string> | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(value)) if (isHexColor(v)) out[k] = v;
  return Object.keys(out).length ? out : undefined;
}

/** 한 템플릿의 직접 고른 색을 넣거나(색) 뺀다(null). */
function withAccent(
  accents: Record<string, string> | undefined,
  templateId: string,
  color: string | null
): Record<string, string> {
  const next = { ...accents };
  if (color && isHexColor(color)) next[templateId] = color;
  else delete next[templateId];
  return next;
}

const NO_DESIGN: DesignChoice = {};

function readDesignRaw(): string {
  try {
    return localStorage.getItem(DESIGN_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function parseDesign(raw: string): DesignChoice {
  try {
    const v = JSON.parse(raw);
    if (typeof v !== "object" || v === null) return NO_DESIGN;
    const out: DesignChoice = {};
    if (typeof v.templateId === "string") out.templateId = v.templateId;
    if (typeof v.variantId === "string") out.variantId = v.variantId;
    if (v.align === "left" || v.align === "center") out.align = v.align;
    if (v.font === "sans" || v.font === "serif") out.font = v.font;
    if (isTone(v.tone)) out.tone = v.tone;
    if (isLang(v.lang)) out.lang = v.lang;
    const accents = cleanAccents(v.customAccents);
    if (accents) out.customAccents = accents;
    return out;
  } catch {
    return NO_DESIGN;
  }
}

export function readDesignChoice(): DesignChoice {
  return parseDesign(readDesignRaw());
}

/** 바뀐 칸만 덮어쓴다. 템플릿을 바꿔도 고르던 색은 남는다. */
function rememberDesign(patch: DesignChoice): void {
  try {
    localStorage.setItem(DESIGN_KEY, JSON.stringify({ ...readDesignChoice(), ...patch }));
  } catch {
    // 저장이 막힌 환경. 기억만 못 하고 화면은 그대로 둔다.
  }
  notify();
}

/** 홈에서 템플릿을 고른다. */
export function chooseTemplate(templateId: string): void {
  rememberDesign({ templateId });
}

/** 홈에서 정렬을 고른다. */
/** 다음에 만들 글의 말투. */
export function chooseTone(tone: ToneId): void {
  rememberDesign({ tone });
}

/** 다음에 만들 카드뉴스의 결과 언어. */
export function chooseLang(lang: LangId): void {
  rememberDesign({ lang });
}

export function chooseAlign(align: TextAlign): void {
  rememberDesign({ align });
}

/** 홈에서 서체(고딕/명조)를 고른다. */
export function chooseFont(font: CardFont): void {
  rememberDesign({ font });
}

/** 홈에서 색 조합을 고른다. 그 템플릿의 직접 고른 색은 지운다. */
export function chooseVariant(templateId: string, variantId: string): void {
  const { customAccents } = readDesignChoice();
  rememberDesign({ variantId, customAccents: withAccent(customAccents, templateId, null) });
}

/** 홈에서 강조색을 직접 고른다. */
export function chooseCustomAccent(templateId: string, color: string): void {
  const { customAccents } = readDesignChoice();
  rememberDesign({ customAccents: withAccent(customAccents, templateId, color) });
}

let designCache: { raw: string; value: DesignChoice } | null = null;

function getDesignSnapshot(): DesignChoice {
  const raw = readDesignRaw();
  if (!designCache || designCache.raw !== raw) {
    designCache = { raw, value: parseDesign(raw) };
  }
  return designCache.value;
}

/** 마지막에 고른 디자인을 읽는다. 서버에서는 빈 값(= 기본 템플릿)으로 그린다. */
export function useDesignChoice(): DesignChoice {
  return useSyncExternalStore(subscribe, getDesignSnapshot, () => NO_DESIGN);
}

// ─── 바깥에서 쓰는 함수 ──────────────────────────────────────────────────────

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * 새 결과를 맨 앞에 저장하고 그 id 를 돌려준다.
 *
 * 홈에서 고른 디자인(= 마지막에 쓴 디자인)을 결과에 붙여 둔다. 그래야
 * 미리보기가 처음부터 고른 모양으로 열린다.
 */
export function saveCardNews(
  keyword: string,
  data: CardNews,
  design: DesignChoice = readDesignChoice()
): string {
  const entry: CardNewsEntry = {
    id: newId(),
    keyword,
    createdAt: new Date().toISOString(),
    data,
    ...design,
  };

  const next = [entry, ...parseHistory(readRaw())].slice(0, MAX_ENTRIES);
  writeHistory(next, entry.id);
  notify();
  return entry.id;
}

/**
 * 고른 템플릿을 기억한다.
 *
 * 화면 상태로만 두면 다른 결과를 보다가 돌아올 때마다 기본값으로 되돌아간다.
 * 어떤 디자인으로 뽑을지는 결과에 붙은 선택이므로 함께 보관한다.
 */
export function setCardNewsTemplate(id: string, templateId: string): void {
  rememberDesign({ templateId });
  const next = parseHistory(readRaw()).map((entry) =>
    entry.id === id ? { ...entry, templateId } : entry
  );
  writeHistory(next, id);
  notify();
}

/**
 * 고른 색 조합을 기억한다. 이유는 `setCardNewsTemplate` 와 같다.
 * 색 조합을 고르면 그 템플릿의 직접 고른 강조색은 지운다. 견본을 눌렀는데
 * 예전에 고른 색이 계속 덮고 있으면 눌러도 안 바뀌는 것처럼 보인다.
 */
export function setCardNewsVariant(id: string, templateId: string, variantId: string): void {
  chooseVariant(templateId, variantId);
  const next = parseHistory(readRaw()).map((entry) =>
    entry.id === id
      ? { ...entry, variantId, customAccents: withAccent(entry.customAccents, templateId, null) }
      : entry
  );
  writeHistory(next, id);
  notify();
}

/** 강조색을 직접 고른다. 바탕은 지금 색 조합 그대로다. */
export function setCardNewsCustomAccent(id: string, templateId: string, color: string): void {
  chooseCustomAccent(templateId, color);
  const next = parseHistory(readRaw()).map((entry) =>
    entry.id === id
      ? { ...entry, customAccents: withAccent(entry.customAccents, templateId, color) }
      : entry
  );
  writeHistory(next, id);
  notify();
}

/** 고른 정렬을 기억한다. 이유는 `setCardNewsTemplate` 와 같다. */
export function setCardNewsAlign(id: string, align: TextAlign): void {
  rememberDesign({ align });
  const next = parseHistory(readRaw()).map((entry) =>
    entry.id === id ? { ...entry, align } : entry
  );
  writeHistory(next, id);
  notify();
}

/** 고른 서체를 기억한다. 이유는 `setCardNewsTemplate` 와 같다. */
export function setCardNewsFont(id: string, font: CardFont): void {
  rememberDesign({ font });
  const next = parseHistory(readRaw()).map((entry) =>
    entry.id === id ? { ...entry, font } : entry
  );
  writeHistory(next, id);
  notify();
}

/**
 * 사람이 고친 내용을 저장한다.
 *
 * 들어온 값을 `normalizeCardNews` 로 한 번 통과시킨다. 편집기가 보내는
 * 것도 결국 사람이 친 글자라, 생성 결과와 같은 문을 지나게 해야 줄 수
 * 상한 같은 규칙이 한 곳에서만 지켜진다.
 */
export function updateCardNewsData(id: string, data: CardNews): void {
  const next = parseHistory(readRaw()).map((entry) =>
    entry.id === id ? { ...entry, data: normalizeCardNews(data) } : entry
  );
  writeHistory(next, id);
  notify();
}

export function deleteCardNews(id: string): void {
  const next = parseHistory(readRaw()).filter((entry) => entry.id !== id);
  writeHistory(next);
  notify();
}

// ─── 훅 ──────────────────────────────────────────────────────────────────────

/** 보관 중인 목록. 최신이 앞이다. */
export function useCardNewsHistory(): CardNewsEntry[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * 하이드레이션이 끝났는지 알려준다.
 *
 * 서버 렌더 결과에는 localStorage 값이 없어서, 이걸 구분하지 않으면 보관된
 * 결과가 있는데도 "생성된 카드뉴스가 없습니다" 화면이 잠깐 스친다.
 */
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
}
