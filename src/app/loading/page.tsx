"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import AdSlot, { AD_SLOTS } from "@/components/AdSlot";
import { readDesignChoice, saveCardNews } from "@/lib/cardNewsStore";
import { DEFAULT_TONE } from "@/lib/tone";
import { DEFAULT_LANG, isLang } from "@/lib/lang";

/**
 * 단계마다 보여 줄 문구와, 그 단계에서 막대가 갈 수 있는 끝.
 *
 * 생성은 요청 두 번이다(`/api/research` → `/api/generate`). 예전에는 문구를
 * 시간에 맞춰 돌렸는데, 이제는 실제로 어느 단계인지 안다. 막대도 단계를
 * 넘지 못하게 막는다. 자료를 다 모으기 전에 "캡션 작성 중"이 뜨면 거짓말이다.
 */
const STAGES_EN = {
  research: { cap: 45, messages: ["Checking sources...", "Searching the latest news..."] },
  generate: {
    cap: 95,
    messages: ["Planning the slides...", "Rewriting the copy...", "Fixing line breaks...", "Writing caption and hashtags..."],
  },
} as const;

const STAGES = {
  research: { cap: 45, messages: ["자료 확인 중...", "최신 정보 검색 중..."] },
  generate: {
    cap: 95,
    messages: ["카드 구성 설계 중...", "문장 다시 쓰는 중...", "줄바꿈 다듬는 중...", "캡션과 해시태그 작성 중..."],
  },
} as const;
type Stage = keyof typeof STAGES;

/**
 * 응답 본문이 JSON 이 아닐 때 사람이 읽을 수 있는 설명으로 바꾼다.
 *
 * 상태 코드가 원인을 가장 잘 말해 준다. 504 와 502 는 거의 언제나
 * "함수가 제한 시간을 넘겨 플랫폼이 끊었다"는 뜻이다.
 */
function describeNonJson(res: Response, body: string): string {
  const head = body.trim().slice(0, 120).replace(/\s+/g, " ");
  if (res.status === 504 || res.status === 502) {
    return `TIMEOUT: 서버가 응답하기 전에 제한 시간을 넘겼습니다. (${res.status})\n\n${head}`;
  }
  return `서버가 예상과 다른 응답을 보냈습니다. (${res.status})\n\n${head}`;
}

/** 오류 응답에서 쓸 만한 설명을 꺼낸다. JSON 이 아니어도 깨지지 않는다. */
async function readError(res: Response): Promise<string> {
  const text = await res.text().catch(() => "");
  try {
    const err = JSON.parse(text);
    return [err.error, err.detail].filter(Boolean).join("\n\n") || `생성 실패 (${res.status})`;
  } catch {
    return describeNonJson(res, text);
  }
}

function LoadingContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const keyword = searchParams.get("keyword") ?? "";
  const url = searchParams.get("url") ?? "";
  // 결과 언어는 주소(?lang=en)로 받는다. 홈이 고른 언어를 실어 보낸다.
  // 렌더 중에 localStorage 를 읽으면 서버 화면과 달라져 하이드레이션이 깨진다.
  const langParam = searchParams.get("lang");
  const lang = isLang(langParam) ? langParam : DEFAULT_LANG;
  const en = lang === "en";
  const stages = en ? STAGES_EN : STAGES;

  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<Stage>("research");
  const [statusIdx, setStatusIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const hasFetched = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    let currentProgress = 0;
    let currentStage: Stage = "research";
    // 단계마다 20초쯤 걸린다고 보고 막대를 민다. 전에는 12초에 95% 에 닿고
    // 그 뒤로는 멈춰 있어서, **기다리는 시간의 대부분을 95% 에서 보냈다.**
    // 그래도 남으면 아래에 흐른 시간을 보여 준다.
    const stageDuration = 20000;
    const intervalMs = 80;
    const increment = 50 / (stageDuration / intervalMs);

    const startedAt = Date.now();
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 500);

    const animInterval = setInterval(() => {
      const { cap, messages } = stages[currentStage];
      const floor = currentStage === "research" ? 0 : stages.research.cap;
      currentProgress = Math.min(currentProgress + increment, cap);
      setProgress(currentProgress);
      const within = (currentProgress - floor) / (cap - floor);
      setStatusIdx(Math.min(Math.floor(within * messages.length), messages.length - 1));
    }, intervalMs);

    /** 한 단계를 부르고 JSON 을 돌려준다. */
    const call = async (path: string, payload: unknown) => {
      const res = await fetch(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        // **먼저 글자로 읽는다.** 응답이 늘 우리 JSON 인 것은 아니다.
        // 함수가 제한 시간을 넘기면 Vercel 이 함수를 죽이고 자기 오류
        // 페이지를 돌려주는데, 그걸 바로 json() 으로 읽으면 구문 오류가
        // 나고 **그 구문 오류가 화면에 뜬다.** 진짜 원인(시간 초과)은
        // 어디에도 안 남는다. 실제로 그렇게 한 번 헤맸다.
        throw new Error(await readError(res));
      }

      const text = await res.text();
      if (!text.trim().startsWith("{")) throw new Error(describeNonJson(res, text));
      return JSON.parse(text);
    };

    const generate = async () => {
      try {
        // 요청을 둘로 나눈 것은 시간 제한 때문이다. 한 요청에서 검색과
        // 생성을 다 하면 합이 서버의 55초 예산을 넘었다. 요청마다 예산이
        // 따로이므로 나누면 단계마다 온전히 쓴다.
        // 말투도 자료 모으기에 넘긴다. 홍보형이면 기사가 아니라 제품·서비스 정보를 모은다(2026-11-05).
        const material = await call("/api/research", { keyword, url, tone: readDesignChoice().tone ?? DEFAULT_TONE, lang });

        currentStage = "generate";
        currentProgress = Math.max(currentProgress, stages.research.cap);
        setStage("generate");
        setStatusIdx(0);

        // 말투와 글 길이. 사진 · 자막 템플릿을 골랐으면 자막처럼 짧게 쓴다(자세한
        // 사실은 캡션으로). 템플릿을 생성 전에 고르게 한 덕에 여기서 알 수 있다.
        const design = readDesignChoice();
        const data = await call("/api/generate", {
          ...material,
          tone: design.tone ?? DEFAULT_TONE,
          lang,
          copy: design.templateId === "photo-caption" ? "caption" : "full",
        });
        // 결과에 고유 주소를 준다. /preview?id=... 로 넘기면 새로고침해도
        // 같은 카드뉴스가 다시 열리고, 주소를 북마크해 둘 수도 있다.
        const id = saveCardNews(keyword, data);

        clearInterval(animInterval);
        clearInterval(tick);

        let p = currentProgress;
        const finishInterval = setInterval(() => {
          p = Math.min(p + 2, 100);
          setProgress(p);
          setStatusIdx(stages.generate.messages.length - 1);
          if (p >= 100) {
            clearInterval(finishInterval);
            setTimeout(() => router.replace(`/preview?id=${id}`), 600);
          }
        }, 30);
      } catch (err: unknown) {
        clearInterval(animInterval);
        clearInterval(tick);
        const msg = err instanceof Error ? err.message : "알 수 없는 오류";
        setError(msg);
      }
    };

    generate();
    return () => {
      clearInterval(animInterval);
      clearInterval(tick);
    };
  }, [keyword, url, lang, router]);

  const circumference = 508;
  const dashOffset = circumference - (progress / 100) * circumference;
  const stageMessages = stages[stage].messages;
  const statusMessage = stageMessages[Math.min(statusIdx, stageMessages.length - 1)];

  if (error) {
    const isRateLimit =
      error.includes("429") ||
      error.includes("할당량") ||
      error.includes("RESOURCE_EXHAUSTED") ||
      error.includes("Resource has been exhausted");
    // 모델이 단종되면 코드를 고치기 전까지 다시 시도해도 소용이 없다.
    // "잠시 후 다시" 안내로 뭉뚱그리면 원인을 영영 못 찾는다.
    const isModelGone =
      error.includes("no longer available") || error.includes("NOT_FOUND");
    const isBusy = error.includes("UNAVAILABLE") || error.includes("high demand");
    // 키가 서버까지 제대로 전달되지 않은 경우. 할당량이나 모델과는 무관하다.
    const isTimeout =
      error.includes("TIMEOUT") ||
      error.includes("제한 시간") ||
      error.includes("504") ||
      error.includes("DEADLINE_EXCEEDED");
    const isAuth =
      error.includes("UNAUTHENTICATED") ||
      error.includes("API_KEY_INVALID") ||
      error.includes("PERMISSION_DENIED") ||
      error.includes("GEMINI_API_KEY가 설정되지");

    const displayError = en
      ? isTimeout
        ? "Creation took too long.\n\nThis happens with long articles or a busy server. Try again, and if it keeps happening, try a different article."
        : isAuth
        ? "The API key did not reach the server properly.\n\nCheck the GEMINI_API_KEY environment variable in Vercel."
        : isModelGone
        ? "The AI model is no longer available.\nRetrying will not help; the MODEL value in src/app/api/generate/route.ts needs updating."
        : isRateLimit
          ? "The AI usage limit has been reached.\nPlease try again later."
          : isBusy
            ? "The AI server is busy. Please try again in a moment."
            : error
      : isTimeout
      ? "생성이 제한 시간을 넘겼습니다.\n\n기사가 길거나 서버가 붐빌 때 생깁니다. 다시 시도해 보시고, 계속 같으면 기사 본문이 아주 긴 경우이니 다른 기사로 한 번 확인해 주세요."
      : isAuth
      ? "API 키가 서버에 제대로 전달되지 않았습니다.\n\nVercel의 환경변수 GEMINI_API_KEY 값을 확인하세요. 따옴표나 공백이 섞여 있지 않아야 하고, Google AI Studio에서 만든 키여야 합니다(클라우드 콘솔의 OAuth 자격증명이 아닙니다). 값을 고친 뒤에는 반드시 재배포해야 반영됩니다."
      : isModelGone
      ? "AI 모델이 단종되어 더 이상 호출되지 않습니다.\n다시 시도해도 같은 결과입니다. src/app/api/generate/route.ts 의 MODEL 값을 현재 쓸 수 있는 모델로 바꿔야 합니다."
      : isRateLimit
        ? "AI 사용량 한도를 넘었습니다.\n구글 AI 스튜디오에서 남은 할당량을 확인하세요. 검색 기능이 붙은 요청은 별도 한도를 씁니다."
        : isBusy
          ? "AI 서버가 혼잡합니다. 잠시 후 다시 시도해주세요."
          : error;

    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 text-center">
        <div className="w-20 h-20 rounded-2xl glass-panel flex items-center justify-center">
          <span translate="no" className="material-symbols-outlined notranslate text-red-400 text-4xl">error</span>
        </div>
        <h2 className="font-korean-bold text-2xl text-white">
          {en
            ? isTimeout
              ? "Timed out"
              : isAuth
              ? "Check the API key settings"
              : isModelGone
              ? "AI model settings need fixing"
              : isRateLimit
                ? "Usage limit"
                : isBusy
                  ? "Server busy"
                  : "Something went wrong"
            : isTimeout
            ? "시간이 초과됐습니다"
            : isAuth
            ? "API 키 설정을 확인해주세요"
            : isModelGone
            ? "AI 모델 설정을 고쳐야 합니다"
            : isRateLimit
              ? "사용량 한도 안내"
              : isBusy
                ? "서버 혼잡 안내"
                : "생성 중 오류가 발생했습니다"}
        </h2>
        <p className="text-white/70 font-korean-reg max-w-md leading-relaxed whitespace-pre-line">{displayError}</p>
        <div className="flex gap-4">
          <button
            onClick={() => router.back()}
            className="px-6 py-3 rounded-xl border border-white/10 text-white hover:bg-white/5 transition-colors font-korean-reg"
          >
            {en ? "Go back" : "돌아가기"}
          </button>
          <button
            onClick={() => {
              hasFetched.current = false;
              setError(null);
              setProgress(0);
              window.location.reload();
            }}
            className="px-6 py-3 rounded-xl cta-gradient text-white font-korean-bold"
          >
            {en ? "Try again" : "다시 시도"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Navigation */}
      <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl border-b border-white/8 h-16">
        {/* 휴대폰에서 로고·알약·버튼이 다 두 줄로 접혔다("CardGen / AI").
            줄바꿈을 막고, 본문 제목과 같은 말인 알약은 휴대폰에서 숨긴다. */}
        <nav className="flex justify-between items-center gap-3 px-4 md:px-12 h-full max-w-7xl mx-auto whitespace-nowrap">
          <Link href={en ? "/en" : "/"} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
            <div className="w-7 h-7 rounded-lg cta-gradient flex items-center justify-center">
              <span translate="no" className="material-symbols-outlined notranslate text-white text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
            </div>
            <span className="font-korean-bold text-white text-base">CardGen AI</span>
          </Link>
          <div className="hidden md:flex items-center gap-3 px-4 py-1.5 rounded-full glass-panel">
            <span translate="no" className="material-symbols-outlined notranslate text-primary text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }}>
              photo_camera
            </span>
            <span className="text-white/60 text-xs font-medium">
              {en ? "Creating your Instagram carousel" : "Instagram 카드뉴스 생성 중"}
            </span>
          </div>
          <button className="cta-gradient text-surface px-4 py-2 rounded-full font-korean-bold text-sm active:scale-95 transition-transform">
            {en ? "Creating..." : "생성 중..."}
          </button>
        </nav>
      </header>

      <main className="relative pt-16 h-screen flex flex-col items-center justify-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 opacity-10 rounded-full"
            style={{ background: "radial-gradient(circle, rgba(59,130,246,0.5) 0%, transparent 70%)", filter: "blur(120px)" }} />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 opacity-10 rounded-full"
            style={{ background: "radial-gradient(circle, rgba(5,102,217,0.5) 0%, transparent 70%)", filter: "blur(120px)" }} />
          <div
            className="absolute top-0 left-0 w-full h-full opacity-5"
            style={{
              backgroundImage: "radial-gradient(circle at 2px 2px, rgba(255,255,255,0.1) 1px, transparent 0)",
              backgroundSize: "40px 40px",
            }}
          />
        </div>

        {/* Scanning line */}
        <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden opacity-20">
          <div
            className="w-full h-px bg-gradient-to-r from-transparent via-primary to-transparent absolute"
            style={{ animation: "scan-line 3s linear infinite" }}
          />
        </div>

        {/* Main loader */}
        <div className="relative z-20 flex flex-col items-center w-full max-w-4xl px-6">
          {/* Progress ring */}
          <div className="relative mb-8">
            <div className="absolute inset-0 rounded-full opacity-20 blur-3xl animate-pulse"
              style={{ background: "linear-gradient(135deg, #3b82f6, #1d4ed8)" }} />
            <div className="relative w-44 h-44 md:w-52 md:h-52 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="50%" cy="50%" fill="transparent" r="45%" stroke="rgba(255,255,255,0.05)" strokeWidth="8" />
                <circle
                  cx="50%"
                  cy="50%"
                  fill="transparent"
                  r="45%"
                  stroke="url(#progressGradient)"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                  strokeWidth="8"
                  className="transition-all duration-500 ease-out"
                />
                <defs>
                  <linearGradient id="progressGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#7cb2ff" />
                    <stop offset="100%" stopColor="#2563eb" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  translate="no" className="material-symbols-outlined notranslate text-4xl animate-pulse"
                  style={{
                    fontVariationSettings: "'FILL' 1",
                    color: "#5b9bff",
                  }}
                >
                  photo_camera
                </span>
                <div className="font-korean-bold text-5xl md:text-6xl mt-1 text-white font-extrabold">
                  {Math.floor(progress)}%
                </div>
              </div>
            </div>
          </div>

          {/* Status */}
          <div className="text-center space-y-3 mb-10 max-w-2xl">
            <h2 className="font-korean-bold text-xl md:text-3xl text-white leading-tight whitespace-nowrap">
              {en ? "Creating your Instagram carousel..." : "인스타그램 카드뉴스 생성 중..."}
            </h2>
            {/* 단계와 흐른 시간을 한 줄에 나란히 두면 휴대폰에서 둘 다 두 줄로
                접혔다. 줄을 나누고 각 줄은 접히지 않게 한다. */}
            <div className="flex items-center justify-center gap-2 whitespace-nowrap">
              <span className="inline-block w-2 h-2 rounded-full bg-primary animate-ping" />
              <p className="font-korean-reg text-white/80 text-sm">{statusMessage}</p>
            </div>
            {/* 흐른 시간. 막대만 보면 멈춘 것처럼 느껴지는데, 초가 올라가면
                적어도 돌아가고 있다는 것은 알 수 있다. */}
            <p className="font-korean-reg text-white/35 text-xs tabular-nums whitespace-nowrap">
              {en ? `${elapsed}s elapsed` : `${elapsed}초 지남`}
              {elapsed >= 40 && (en ? " · This can take over a minute" : " · 1분 넘게 걸릴 수 있어요")}
            </p>
          </div>


          {/* Log bar */}
          <div className="mt-8 w-full glass-panel p-3 px-4 rounded-xl flex items-center gap-4 border border-white/5">
            <div className="flex gap-1.5">
              <div className="w-2 h-2 rounded-full bg-red-400 opacity-60" />
              <div className="w-2 h-2 rounded-full bg-primary" />
              <div className="w-2 h-2 rounded-full bg-primary/40" />
            </div>
            <div className="hidden md:block flex-1 h-px bg-white/10" />
            <code className="min-w-0 flex-1 md:flex-none truncate text-[10px] font-mono text-white/30 uppercase tracking-widest">
              cardgen_ai · instagram · {keyword ? <>keyword=&quot;{keyword}&quot;</> : <>url=&quot;{url}&quot;</>}
            </code>
          </div>

          {/* 기다리는 동안 보는 광고 칸. 애드센스 번호가 없으면 아무것도 그리지 않는다. */}
          <AdSlot slot={AD_SLOTS.loading} height={100} className="mt-6 max-w-[728px]" />
        </div>
      </main>
    </>
  );
}

export default function LoadingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-white">Loading...</div>}>
      <LoadingContent />
    </Suspense>
  );
}
