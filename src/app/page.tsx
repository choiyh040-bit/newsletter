"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import TemplatePicker from "@/components/TemplatePicker";
import TonePicker from "@/components/TonePicker";
import LangPicker from "@/components/LangPicker";
import MobileMenu from "@/components/MobileMenu";
import { INFO_LINKS } from "@/components/InfoPage";
import { FeatureCard } from "@/components/SampleCards";
import InAppBanner from "@/components/InAppBanner";
import { readDesignChoice, useCardNewsHistory, useIsHydrated } from "@/lib/cardNewsStore";
import { DEFAULT_LANG } from "@/lib/lang";

/** 설명 문장을 줄 단위로 그린다. 한 원소가 한 줄이다. 좁은 화면에서는 줄 안에서 띄어쓰기 기준으로 한 번 더 넘어간다. */
function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <>
      {lines.map((line) => (
        <span key={line} className="block">
          {line}
        </span>
      ))}
    </>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [animatedStats, setAnimatedStats] = useState([0, 0, 0]);
  const heroRef = useRef<HTMLDivElement>(null);
  // 이 브라우저에서 만든 결과. 있으면 입력칸 아래에 "내 카드뉴스"로 가는 길을 보여 준다.
  const history = useCardNewsHistory();
  const hydrated = useIsHydrated();

  const stats = [
    { value: 1080, label: "카드 가로", suffix: "px" },
    { value: 1350, label: "카드 세로", suffix: "px" },
    { value: 7, label: "최대 카드 수", suffix: "장" },
  ];

  useEffect(() => {
    const timer = setTimeout(() => {
      stats.forEach((stat, i) => {
        let current = 0;
        const step = stat.value / 60;
        const interval = setInterval(() => {
          current = Math.min(current + step, stat.value);
          setAnimatedStats((prev) => {
            const next = [...prev];
            next[i] = Math.floor(current);
            return next;
          });
          if (current >= stat.value) clearInterval(interval);
        }, 16);
      });
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const handleGenerate = () => {
    if (!query.trim()) return;
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = query.match(urlRegex);
    const extractedUrl = urls ? urls[0] : "";
    // URL 만 넣었으면 키워드는 비워 보낸다. 예전에는 "웹페이지 내용 분석 및
    // 요약"이라는 가짜 키워드를 채웠는데, 기사 본문을 못 읽으면 서버가 **그
    // 문구로 검색을** 했다. 비워 두면 서버가 주소 자체로 검색한다.
    const extractedKeyword = query.replace(urlRegex, "").trim();
    const params = new URLSearchParams({ keyword: extractedKeyword, lang: readDesignChoice().lang ?? DEFAULT_LANG });
    if (extractedUrl) params.append("url", extractedUrl);
    router.push(`/loading?${params.toString()}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleGenerate();
  };

  return (
    <>
      {/* ─── TopNav ─────────────────────────────────────────── */}
      <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl border-b border-white/8">
        <div className="flex justify-between items-center gap-2 px-4 md:px-12 h-16 w-full max-w-7xl mx-auto">
          <Link href="/" className="flex items-center gap-2 md:gap-2.5 hover:opacity-80 transition-opacity whitespace-nowrap">
            <div className="w-8 h-8 rounded-xl cta-gradient flex items-center justify-center">
              <span translate="no" className="material-symbols-outlined notranslate text-white text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                auto_awesome
              </span>
            </div>
            <span className="font-korean-bold text-base md:text-lg text-white tracking-tight">CardGen AI</span>
          </Link>
          <nav className="hidden md:flex items-center gap-8">
            <Link className="text-white/80 font-medium hover:text-primary transition-colors text-sm" href="/">홈</Link>
            <Link className="text-white/50 font-medium hover:text-primary transition-colors text-sm" href="#features">기능</Link>
            <Link className="text-white/50 font-medium hover:text-primary transition-colors text-sm" href="#examples">예시</Link>
            <Link className="text-white/50 font-medium hover:text-primary transition-colors text-sm" href="/my">내 카드뉴스</Link>
            <Link className="text-white/50 font-medium hover:text-primary transition-colors text-sm" href="/guide">사용법</Link>
            <Link className="text-white/50 font-medium hover:text-primary transition-colors text-sm" href="/feedback">피드백</Link>
            <Link className="text-white/50 font-medium hover:text-primary transition-colors text-sm" href="/en?lang=en" prefetch={false}>English</Link>
          </nav>
          <div className="flex items-center gap-1.5">
            {/* 휴대폰에서는 가로 메뉴가 숨으므로 언어 전환만 머리에 바로 둔다 */}
            <Link className="md:hidden text-white/70 font-medium text-sm px-1.5 py-2 whitespace-nowrap" href="/en?lang=en" prefetch={false}>English</Link>
            <MobileMenu extra={[{ href: "#features", label: "기능" }, { href: "#examples", label: "예시" }, { href: "/en?lang=en", label: "English" }]} />
          <button
            onClick={handleGenerate}
            className="cta-gradient text-white px-3 md:px-5 py-2 rounded-full text-sm font-korean-bold hover:brightness-110 active:scale-95 transition-all shadow-lg whitespace-nowrap"
            style={{ boxShadow: "0 4px 20px rgba(37,99,235,0.35)" }}
          >
            지금 시작하기
          </button>
          </div>
        </div>
      </header>

      <main className="pt-16 ko-text">
        {/* ─── Hero Section ────────────────────────────────── */}
        <section ref={heroRef} className="relative min-h-[100svh] flex flex-col items-center justify-center text-center px-6 overflow-hidden">
          {/* Aurora BG */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full opacity-30"
              style={{ background: "radial-gradient(circle, rgba(59,130,246,0.4) 0%, transparent 65%)", filter: "blur(80px)" }} />
            <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full opacity-20"
              style={{ background: "radial-gradient(circle, rgba(5,102,217,0.5) 0%, transparent 65%)", filter: "blur(80px)" }} />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] opacity-10"
              style={{ background: "radial-gradient(ellipse, rgba(96,165,250,0.3) 0%, transparent 70%)", filter: "blur(40px)" }} />
          </div>

          <div className="relative z-10 w-full max-w-4xl mx-auto">
            <InAppBanner />
            {/* Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel mb-6 animate-pulse">
              <span className="w-2 h-2 rounded-full bg-primary"></span>
              <span className="text-white/70 text-xs font-medium">Gemini 기반 · 실시간 검색 지원</span>
            </div>

            <h1 className="font-korean-bold text-[38px] md:text-[72px] leading-[1.15] text-white mb-6">
              <span className="text-primary">인스타그램 카드뉴스</span>
              <br />
              <span className="text-white/60 text-[28px] md:text-[48px]">기사 하나로 최대 7장</span>
            </h1>

            <p className="font-korean-reg text-white/60 text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-10">
              <Lines
                lines={[
                  "키워드를 넣으면 최신 뉴스를 검색하고,",
                  "기사 URL을 넣으면 그 본문을 읽어",
                  "인스타그램 카드뉴스를 한 번에 만듭니다.",
                ]}
              />
            </p>

            {/* Input */}
            <div className="relative w-full max-w-2xl mx-auto">
              <div className="relative flex items-center glass-panel p-2 rounded-2xl border border-white/10 hover:border-primary/40 transition-colors"
                style={{ boxShadow: "0 0 40px rgba(59,130,246,0.12)" }}>
                <span translate="no" className="material-symbols-outlined notranslate ml-2 md:ml-4 text-primary/70">search</span>
                <input
                  id="query-input"
                  className="w-full min-w-0 bg-transparent border-none focus:ring-0 text-white placeholder-white/30 font-korean-reg px-1.5 md:px-4 py-3 outline-none text-[15px]"
                  placeholder="키워드 또는 기사 URL"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                />
                <button
                  id="generate-btn"
                  onClick={handleGenerate}
                  disabled={!query.trim()}
                  className="cta-gradient text-white px-4 md:px-7 py-3 rounded-xl font-korean-bold text-sm flex items-center gap-2 hover:brightness-110 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap flex-shrink-0"
                >
                  {/* 휴대폰에서는 버튼을 줄여 입력칸 안내 문구가 다 보이게 한다. */}
                  <span className="md:hidden">생성</span>
                  <span className="hidden md:inline">생성하기</span>
                  {/* 아이콘 서체 CSS 가 display 를 덮어써서 hidden 이 안 먹는다. 감싸서 숨긴다. */}
                  <span className="hidden md:inline-flex">
                    <span translate="no" className="material-symbols-outlined notranslate text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>bolt</span>
                  </span>
                </button>
              </div>
              <p className="text-white/30 text-xs mt-2 text-center leading-relaxed">
                <Lines lines={["예: “가을 패션 트렌드”, “성수동 팝업스토어”", "기사 주소를 넣으면 그 기사 내용으로만 만듭니다"]} />
              </p>
              {hydrated && history.length > 0 && (
                <Link
                  href="/my"
                  data-my-link
                  className="inline-flex items-center gap-1.5 mt-3 px-3.5 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-korean-bold hover:bg-primary/20 transition-colors"
                >
                  <span translate="no" className="material-symbols-outlined notranslate text-[16px]">history</span>
                  내 카드뉴스 {history.length}건 보기 →
                </Link>
              )}
              <LangPicker />
              <TonePicker />
              <TemplatePicker />
            </div>

            {/* Stats */}
            <div className="flex justify-center gap-8 md:gap-16 mt-14">
              {stats.map((stat, i) => (
                <div key={i} className="text-center">
                  <div className="font-korean-bold text-2xl md:text-3xl text-primary">
                    {animatedStats[i]}{stat.suffix}
                  </div>
                  <div className="text-white/40 text-xs mt-1 font-korean-reg">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

        </section>

        {/* ─── Features Section ─────────────────────────────── */}
        <section id="features" className="py-24 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel mb-4">
              <span translate="no" className="material-symbols-outlined notranslate text-primary text-[14px]">auto_awesome</span>
              <span className="text-white/70 text-xs font-medium">핵심 기능</span>
            </div>
            <h2 className="font-korean-bold text-3xl md:text-5xl text-white mb-4">인스타그램에 집중합니다</h2>
            <p className="font-korean-reg text-white/50 text-base max-w-xl mx-auto">
              <Lines lines={["카드뉴스 하나만 제대로.", "인스타그램 피드에 맞춘 콘텐츠를 만듭니다."]} />
            </p>
          </div>

          <div className="grid grid-cols-1 max-w-xl mx-auto">
            {/* Instagram Feature Card */}
            <div className="glass-panel p-8 border border-white/8 hover:border-primary/40 transition-all group relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 rounded-full opacity-10 pointer-events-none"
                style={{ background: "radial-gradient(circle, #3b82f6, transparent)", filter: "blur(40px)" }} />
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, #3b82f6, #1d4ed8)" }}>
                  <span translate="no" className="material-symbols-outlined notranslate text-white" style={{ fontVariationSettings: "'FILL' 1" }}>photo_camera</span>
                </div>
                <div>
                  <h3 className="font-korean-bold text-white text-xl">Instagram 카드뉴스</h3>
                  <p className="text-white/40 text-sm">1080 × 1350 (4:5) · 5~7장</p>
                </div>
              </div>
              <div className="relative rounded-2xl overflow-hidden mb-6 flex items-center justify-center pt-6 pb-10"
                style={{ background: "linear-gradient(160deg, rgba(37,99,235,0.35), rgba(11,19,38,0.2))" }}>
                <div className="shadow-2xl">
                  <FeatureCard height={250} />
                </div>
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="flex gap-1.5 justify-center">
                    {[...Array(5)].map((_, i) => (
                      <div key={i} className={`h-1.5 rounded-full bg-white ${i === 0 ? "w-6" : "w-1.5 opacity-40"}`} />
                    ))}
                  </div>
                </div>
              </div>
              <ul className="space-y-3">
                {["키워드로 최신 기사 검색", "기사 URL이면 본문까지 읽어옴", "디자인은 만든 뒤에도 바로 바꾸기", "표지 + 상세 + 마무리 자동 구성", "캡션 + 해시태그 + 출처 자동 작성", "PNG 한 장씩 또는 전체 ZIP으로 저장"].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-white/70 text-sm">
                    {/* 동그라미 없이 체크만(2026-10-16 사용자 지정 색). */}
                    <span translate="no" className="material-symbols-outlined notranslate flex-shrink-0 text-[20px] leading-none" style={{ color: "#D1F9FF" }}>check</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

          </div>
        </section>

        {/* ─── How It Works ─────────────────────────────────── */}
        <section className="py-24 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-korean-bold text-3xl md:text-5xl text-white mb-4">3단계로 끝</h2>
            <p className="font-korean-reg text-white/50 text-base">복잡한 과정 없이 단 3단계만 거치면 완성입니다</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { num: "01", icon: "edit", title: "입력하고 디자인 고르기", desc: ["키워드나 기사 URL을 넣고", "카드 디자인을 고르세요."], color: "from-sky-500 to-blue-600" },
              { num: "02", icon: "neurology", title: "AI 자동 생성", desc: ["기사를 읽거나 검색해 사실을 확인하고", "카드 5~7장을 구성합니다."], color: "from-blue-500 to-blue-700" },
              { num: "03", icon: "download", title: "PNG 저장", desc: ["카드를 PNG로 내려받고", "캡션을 복사해 그대로 올리면 끝!"], color: "from-blue-600 to-indigo-800" },
            ].map((step) => (
              <div key={step.num} className="glass-panel p-8 border border-white/8 hover:border-white/15 transition-all text-center group">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center mx-auto mb-5 group-hover:scale-110 transition-transform shadow-lg`}>
                  <span translate="no" className="material-symbols-outlined notranslate text-white text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>{step.icon}</span>
                </div>
                <div className="text-primary/40 font-mono text-xs font-bold mb-2">{step.num}</div>
                <h3 className="font-korean-bold text-white text-xl mb-3">{step.title}</h3>
                <p className="font-korean-reg text-white/50 text-sm leading-relaxed"><Lines lines={step.desc} /></p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── 제작 규칙 ─────────────────────────────────── */}
        <section id="examples" className="py-24 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-korean-bold text-3xl md:text-5xl text-white mb-4">지키는 규칙</h2>
            <p className="font-korean-reg text-white/50 text-base max-w-xl mx-auto">
              <Lines lines={["그럴듯해 보이는 것보다,", "올려도 문제 없는 것을 만듭니다."]} />
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl mx-auto">
            {[
              {
                icon: "edit_note",
                title: "원문을 베끼지 않습니다",
                desc: ["기사 문장을 그대로 옮기지 않고", "새 문장으로 다시 씁니다.", "직접인용은 15단어 미만, 한 번만 씁니다."],
              },
              {
                icon: "copyright",
                title: "저작권 안전한 배경만",
                desc: ["보도 사진은 쓰지 않습니다.", "상업적 사용이 허용된 사진만 찾아 쓰고", "작가와 출처를 함께 적습니다."],
              },
              {
                icon: "format_line_spacing",
                title: "줄바꿈을 직접 끊습니다",
                desc: ["자동 줄바꿈에 맡기면", "서술어가 혼자 남습니다.", "의미 단위로 미리 나눠서 그립니다."],
              },
              {
                icon: "crop_portrait",
                title: "1080 × 1350 고정",
                desc: ["인스타그램 세로 피드에 잘리지 않는", "4:5 규격으로 뽑습니다.", "미리보기와 저장 결과가 같습니다."],
              },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="glass-panel p-6">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <span translate="no" className="material-symbols-outlined notranslate text-primary text-xl">{icon}</span>
                </div>
                <h4 className="font-korean-bold text-white text-base mb-2">{title}</h4>
                <p className="text-white/50 text-sm leading-relaxed font-korean-reg"><Lines lines={desc} /></p>
              </div>
            ))}
          </div>
        </section>

        {/* ─── CTA Section ─────────────────────────────────── */}
        <section className="py-24 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="relative glass-panel p-12 md:p-20 text-center overflow-hidden border border-white/8">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] opacity-20"
                style={{ background: "radial-gradient(ellipse, rgba(59,130,246,0.6) 0%, transparent 70%)", filter: "blur(60px)" }} />
            </div>
            <div className="relative z-10">
              <h2 className="font-korean-bold text-3xl md:text-5xl text-white mb-5">
                지금 바로 무료로<br />카드뉴스 만들기
              </h2>
              <p className="font-korean-reg text-white/60 text-base max-w-lg mx-auto mb-10 leading-relaxed">
                로그인 없이 바로 시작할 수 있어요.<br />만든 카드는 PNG로 바로 내려받습니다.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={handleGenerate}
                  className="cta-gradient text-white px-10 py-4 rounded-2xl font-korean-bold text-lg shadow-2xl hover:scale-105 active:scale-95 transition-all"
                  style={{ boxShadow: "0 20px 60px rgba(37,99,235,0.4)" }}
                >
                  카드뉴스 만들기 →
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Footer ──────────────────────────────────────────── */}
      <footer className="border-t border-white/5 bg-surface-container-lowest py-10">
        <div className="flex flex-col md:flex-row justify-between items-center px-6 md:px-12 gap-4 max-w-7xl mx-auto">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg cta-gradient flex items-center justify-center">
              <span translate="no" className="material-symbols-outlined notranslate text-white text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
            </div>
            <span className="font-korean-bold text-white text-base">CardGen AI</span>
          </div>
          <p className="text-white/30 text-xs">© 2026 CardGen AI. Powered by Gemini.</p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {INFO_LINKS.map((l) => (
              <Link key={l.href} className="text-white/30 hover:text-white/60 transition-colors text-xs" href={l.href}>
                {l.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>
    </>
  );
}
