import * as cheerio from "cheerio";
import { pickOfficial } from "@/lib/officialSite";
import { pressName } from "@/lib/pressNames";
import { isTone, type ToneId } from "@/lib/tone";
import { DEFAULT_LANG, isLang, type LangId } from "@/lib/lang";
import {
  client,
  failure,
  startBudget,
  THINKING,
  TryNextModel,
  withFallback,
} from "@/lib/gemini";

/**
 * 카드뉴스의 근거를 모은다. 두 단계 중 첫 번째.
 *
 * 기사 URL 을 줬고 본문을 읽어 오면 그 본문이 곧 근거다. 모델을 부르지
 * 않는다. 못 읽었거나 키워드만 줬으면 검색 도구로 사실을 모은다.
 * 결과는 화면이 받아 두었다가 `/api/generate` 에 그대로 넘긴다.
 */
export const maxDuration = 60;

/** 기사 본문을 읽어올 때 기다릴 시간. 이보다 오래 걸리면 검색으로 모은다. */
const ARTICLE_FETCH_TIMEOUT_MS = 6_000;
const ARTICLE_MAX_CHARS = 6_000;

/** 기사 URL에서 사람이 읽는 본문만 뽑아낸다. 실패하면 빈 문자열. */
async function readArticle(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(ARTICLE_FETCH_TIMEOUT_MS),
      // 언론사 다수가 봇처럼 보이는 UA 를 막는다. 평범한 브라우저로 요청해야
      // 본문을 받아올 확률이 높고, 본문을 받아와야 검색 할당량을 안 쓴다.
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.8",
      },
    });
    if (!res.ok) return "";

    const $ = cheerio.load(await res.text());
    $("script, style, noscript, iframe, nav, header, footer, aside").remove();

    // 기사 본문이 들어가는 흔한 컨테이너를 먼저 찾고, 없으면 body 전체를 쓴다.
    const article = $("article").text() || $("#articleBody").text() || $("body").text();
    return article.replace(/\s+/g, " ").trim().slice(0, ARTICLE_MAX_CHARS);
  } catch {
    return "";
  }
}

/** 검색으로 모은 자료의 최대 길이. 기사 본문과 같은 선으로 자른다. */
const RESEARCH_MAX_CHARS = ARTICLE_MAX_CHARS;

/**
 * 검색 도구로 자료만 모은다. 카드뉴스는 만들지 않는다.
 *
 * 결과는 평문 사실 목록이다. JSON 도, 줄 배열도, 강조 표시도 시키지 않는다.
 * 그런 규칙을 지키느라 생각하는 시간이 한 번에 몰렸던 것이 문제였으므로,
 * 이 단계는 찾고 옮겨 적는 일만 한다.
 *
 * 검색 도구는 일반 생성과 **할당량이 따로**다. 이 단계만 그 할당량을 쓴다.
 */
/** 출처 하나. 카드뉴스 결과의 `source` 와 같은 모양이다. */
interface Link {
  name: string;
  url: string;
}

/**
 * 출처를 몇 개까지 돌려줄지. **하나로 통일한다**(2026-10-15).
 *
 * 처음엔 근거를 최대 3개 붙였는데, 매체가 제각각이라 게시물에 출처가 여럿
 * 붙어 산만했다(사용자). 가장 앞선 근거 하나만 쓰고, 캡션도 그 한 곳만 밝힌다.
 */
const MAX_LINKS = 1;

/**
 * 출처로 쓰지 않을 곳. 언론사·기관 기사가 아니다.
 *
 * 검색 근거에 인스타그램 게시물이 섞여 실제로 출처로 붙었다. 남의 게시물을
 * 출처로 다는 것은 기사 출처가 아니다. 이런 곳은 건너뛰고 다음 근거를 본다.
 */
const NOT_A_SOURCE =
  /(^|\.)(instagram\.com|facebook\.com|youtube\.com|youtu\.be|x\.com|twitter\.com|threads\.net|tiktok\.com|blog\.naver\.com|cafe\.naver\.com|tistory\.com|brunch\.co\.kr|namu\.wiki|wikipedia\.org)$/;

/** 구글 경유 주소 하나를 실제 기사 주소로 바꿀 때 기다릴 시간. */
const RESOLVE_TIMEOUT_MS = 3_000;

/**
 * 검색 근거의 주소를 실제 기사 주소로 바꾼다.
 *
 * 구글은 기사 주소를 바로 주지 않고 `vertexaisearch.cloud.google.com/
 * grounding-api-redirect/...` 경유 주소를 준다. 이 주소는 한동안만 살아
 * 있어서 그대로 게시물에 붙이면 나중에 깨진다. 따라가서(리디렉션) 도착하는
 * 기사 주소를 쓴다. 못 따라가면 그 출처는 뺀다. 깨질 주소를 주느니 없는 편이
 * 낫다.
 */
async function resolveLinks(
  chunks: { web?: { uri?: string; title?: string } }[]
): Promise<Link[]> {
  const settled = await Promise.all(
    // 앞쪽 근거가 걸러질 수 있으니(소셜·블로그) 다섯 개까지 본다.
    chunks.slice(0, 5).map(async ({ web }) => {
      if (!web?.uri) return null;
      try {
        const res = await fetch(web.uri, {
          redirect: "manual",
          signal: AbortSignal.timeout(RESOLVE_TIMEOUT_MS),
        });
        const location = res.headers.get("location");
        const url = location ? new URL(location, web.uri).toString() : "";
        if (!/^https?:\/\//.test(url) || url.includes("vertexaisearch.cloud.google.com")) return null;
        if (NOT_A_SOURCE.test(new URL(url).hostname)) return null;
        return { name: pressName(url) ?? (web.title || new URL(url).hostname), url };
      } catch {
        return null;
      }
    })
  );
  const seen = new Set<string>();
  // 몇 개를 쓸지는 부르는 쪽이 정한다(`MAX_LINKS`). 홍보형은 이 후보 중 공식 사이트를 고른다.
  return settled.filter((l): l is Link => !!l && !seen.has(l.url) && !!seen.add(l.url));
}


/**
 * 오늘 날짜(한국 시간). 모델은 오늘이 언제인지 모른다. 알려 주지 않으면 "가을 패션 트렌드"처럼
 * 해마다 나오는 주제에서 묵은 해(2024년) 기사를 골라 왔다(2026-10-16 발견, 10-22 고침).
 */
function todayKST(now = new Date()): { label: string; year: string } {
  const parts = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { label: `${get("year")}년 ${get("month")} ${get("day")}일`, year: get("year") };
}

/**
 * 홍보형 자료 모으기. 홍보형은 키워드·주소가 **홍보할 대상**(제품·서비스·가게·행사)이다. 기사를 찾아 사실을
 * 정리하면 홍보글이 아니라 기사 요약이 된다(2026-11-05 사용자: "기사 검색이 홍보에도 적용돼 남았다").
 */
function promoPrompt(subject: string, today: { label: string; year: string }, lang: LangId = DEFAULT_LANG): string {
  if (lang === "en") {
    return `Use Google Search to find information about the following product, service, shop or event, and collect facts to base a promotional carousel on.

Today is ${today.label}.
Subject to promote: ${subject}

- **Run the Google Search tool before answering.** Do not rely on memory.
- Check the **official website / official announcements** first, then reputable coverage.
- Collect: what it is (one line), features and strengths, who it is for, price, dates and opening hours,
  location, how to book/buy/apply, offers and events.
- For dated events, use the **${today.year}** edition. Do not use past events.
- Confirmed facts only. Superlatives like "first" or "largest" only when official material says so.
  No personal reviews or subjective blog opinions.
- Collect at least eight short, non-overlapping facts.
- End with a "Source:" line naming where the facts came from.
- If you confirmed the official website, add one line below it: "Official site: URL". If not confirmed, omit it.
- Plain list, within ${RESEARCH_MAX_CHARS / 2} characters. No introduction or closing.`;
  }
  return `Google 검색으로 다음 제품·서비스·가게·행사에 대한 정보를 찾아, 홍보 카드뉴스의 근거로 쓸 사실을 정리하세요.

오늘은 ${today.label}입니다.
홍보할 대상: ${subject}

- **답하기 전에 반드시 Google 검색 도구를 실행하세요.** 기억에 의존해 답하지 마세요.
- **공식 홈페이지·공식 안내**를 먼저 보고, 없으면 믿을 만한 소개 기사를 보세요.
- 이런 것을 모으세요: 무엇인지(한 줄 소개), 특징·장점, 누구에게 좋은지, 가격·요금, 기간·운영 시간,
  위치·찾아가는 법, 신청·구매·예약 방법, 혜택·이벤트.
- 행사·이벤트처럼 기간이 있는 것은 **${today.year}년 것**을 쓰세요. 지난 행사는 쓰지 마세요.
- 확인된 사실만 적으세요. 효능·순위·"최초/최대" 같은 말은 공식 자료에 있을 때만 적고, 없으면 빼세요.
  개인 후기·블로그의 주관적 평가는 적지 마세요.
- 짧은 사실 단위로, 서로 겹치지 않게 여덟 개 이상 모으세요.
- 맨 끝에 "출처:" 줄을 두고 근거로 삼은 곳(공식 사이트 이름 등)을 적으세요.
- 공식 홈페이지를 확인했으면 그 아래 "공식 사이트: 주소" 한 줄을 적으세요. 확인하지 못했으면 쓰지 마세요.
- 평문 목록으로 ${RESEARCH_MAX_CHARS / 2}자 이내. 머리말이나 맺음말은 쓰지 마세요.`;
}

async function research(
  model: string,
  subject: string,
  signal?: AbortSignal,
  tone: ToneId = "news",
  lang: LangId = DEFAULT_LANG
): Promise<{ text: string; links: Link[] }> {
  const today = todayKST();
  const response = await client().models.generateContent({
    model,
    contents: tone === "promo" ? promoPrompt(subject, today, lang) : lang === "en" ? `Use Google Search to find the latest English-language news articles on the following topic, and collect facts to base a carousel on.

Today is ${today.label}.
Topic: ${subject}

- **Run the Google Search tool before answering.** Do not rely on memory.
- Base it on the most recent one or two articles. Do not mix separate stories.
- Choose **recent articles as of today**. For recurring topics (seasonal trends, annual events), use **${today.year}** articles only, and add "${today.year}" to your search.
- Note the publication date next to each fact.
- Confirmed facts only: names, dates, figures, programme names, schedules.
- Do not include anything you could not confirm in search. No speculation or evaluation.
- Do not copy article sentences. Write short fact units in English.
- Collect at least eight non-overlapping facts, enough to fill seven slides (five detail slides).
- End with a "Source:" line naming the outlet and article title.
- Plain list, within ${RESEARCH_MAX_CHARS / 2} characters. No introduction or closing.` : `Google 검색으로 다음 주제의 최신 한국 기사를 찾아, 카드뉴스의 근거로 쓸 사실을 정리하세요.

오늘은 ${today.label}입니다.
주제: ${subject}

- **답하기 전에 반드시 Google 검색 도구를 실행하세요.** 기억에 의존해 답하지 마세요.
- 가장 최근의 기사 한두 건을 중심으로 정리하세요. 여러 사건을 섞지 마세요.
- **오늘 기준으로 최근 기사**를 고르세요. 계절 트렌드·연례 행사처럼 해마다 같은 주제의 기사가 나오는
  경우에는 반드시 **${today.year}년 기사**를 쓰고, 지난해 이전 기사는 쓰지 마세요. 검색할 때 "${today.year}"를 붙이세요.
- 사실마다 그 기사가 나온 날짜를 함께 적으세요.
- 기관명, 날짜, 금액·건수 같은 수치, 사업 이름, 일정처럼 확인된 사실만 적으세요.
- 검색에서 확인하지 못한 것은 적지 마세요. 추측이나 평가는 넣지 마세요.
- 기사 문장을 그대로 옮기지 말고 짧은 사실 단위로 적으세요.
- 카드 일곱 장(상세 다섯 장)을 채울 수 있게, 확인된 사실을 서로 겹치지 않게 여덟 개 이상 모으세요.
- 맨 끝에 "출처:" 줄을 두고 근거로 삼은 매체명과 기사 제목을 적으세요.
- 평문 목록으로 ${RESEARCH_MAX_CHARS / 2}자 이내. 머리말이나 맺음말은 쓰지 마세요.`,
    config: {
      ...THINKING,
      tools: [{ googleSearch: {} }],
      ...(signal ? { abortSignal: signal } : {}),
    },
  });

  const text = (response.text ?? "").trim();
  if (!text) {
    throw new TryNextModel(
      "검색으로 자료를 찾지 못했습니다. 키워드를 바꾸거나 기사 URL을 넣어 주세요."
    );
  }

  // 검색 근거 표시(groundingMetadata)가 없어도 **거르지 않는다.**
  // 처음에는 표시가 없으면 "검색 안 하고 기억으로 썼다"고 보고 버렸다. 그런데
  // lite 모델은 오늘 날짜의 사실을 담아 답하면서도(= 검색을 했다) 표시를 비워
  // 보낼 때가 많았다. 같은 프롬프트로 세 번 연속 그랬다. 표시로는 검색 여부를
  // 가릴 수 없으니 멀쩡한 답을 버리지 않고, 로그로만 남겨 지켜본다.
  const grounding = response.candidates?.[0]?.groundingMetadata;
  if (!grounding?.groundingChunks?.length && !grounding?.webSearchQueries?.length) {
    console.warn(`[research] ${model}: 검색 근거 표시 없음 (답은 받음)`);
  }
  const resolved = await resolveLinks(grounding?.groundingChunks ?? []);
  // 홍보형은 확인된 공식 사이트만 링크로 쓴다. 없으면 비운다(캡션에 "자세히 보기" 줄이 안 붙는다).
  const official =
    tone === "promo" ? await pickOfficial(text, resolved, { notSource: NOT_A_SOURCE, timeoutMs: RESOLVE_TIMEOUT_MS }) : null;
  const links = tone === "promo" ? (official ? [official] : []) : resolved.slice(0, MAX_LINKS);
  console.info(
    `[research] ${model}: 출처 주소 ${links.length}개 (근거 ${grounding?.groundingChunks?.length ?? 0}개 중)`
  );
  return { text: text.slice(0, RESEARCH_MAX_CHARS), links };
}

export async function POST(request: Request) {
  const left = startBudget();
  let keyword: string;
  let url: string;
  let tone: ToneId;
  let lang: LangId;

  try {
    const body = await request.json();
    keyword = typeof body.keyword === "string" ? body.keyword.trim() : "";
    url = typeof body.url === "string" ? body.url.trim() : "";
    tone = isTone(body.tone) ? body.tone : "news";
    lang = isLang(body.lang) ? body.lang : DEFAULT_LANG;
  } catch {
    return Response.json({ error: "요청 본문을 읽을 수 없습니다." }, { status: 400 });
  }

  if (!keyword && !url) {
    return Response.json(
      { error: "키워드나 기사 URL 중 하나는 입력해야 합니다." },
      { status: 400 }
    );
  }

  const article = url ? await readArticle(url) : "";
  // 본문을 못 읽었는데 키워드도 없으면 검색할 거리가 없다. 그럴 때는 주소
  // 자체를 준다. "입력된 기사 내용 요약" 같은 문구로는 아무것도 못 찾는다.
  const promo = tone === "promo";
  const subject = keyword || (article ? (promo ? "아래 소개 페이지의 제품·서비스" : "아래 기사 본문의 내용") : url);

  if (article) {
    console.info(`[research] ${promo ? "소개 페이지" : "기사 본문"} ${article.length}자를 읽었습니다. 검색하지 않습니다.`);
    // 출처 주소는 모델에게 받아 적게 하지 않고 **서버가 아는 주소**를 붙인다.
    // 모델은 주소를 지어낸다. 기사 URL 로 만든 경우 그 URL 이 곧 출처다.
    const links: Link[] = [{ name: pressName(url) ?? new URL(url).hostname.replace(/^www\./, ""), url }];
    // 홍보형이면 주소는 기사가 아니라 홍보할 대상의 소개 페이지다.
    return Response.json({ subject, material: promo ? "소개 페이지" : "기사 본문", evidence: article, links });
  }
  if (url) console.warn("[research] 기사 본문을 읽지 못해 검색으로 자료를 모읍니다:", url);

  try {
    // 검색은 flash 부터 쓴다. lite 는 출처 주소를 주지 않는다(gemini.ts 의 Tier).
    const { text: evidence, links } = await withFallback(
      (model, signal) => research(model, subject, signal, tone, lang),
      left,
      "검색",
      "flash"
    );
    console.info(`[research] 검색 자료 ${evidence.length}자`);
    return Response.json({ subject, material: "검색 자료", evidence, links });
  } catch (error) {
    console.error("[research] 실패:", error);
    return failure(error, "자료 검색");
  }
}
