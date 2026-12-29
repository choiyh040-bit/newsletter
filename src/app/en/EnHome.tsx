"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import TemplatePicker from "@/components/TemplatePicker";
import TonePicker from "@/components/TonePicker";
import LangPicker from "@/components/LangPicker";
import { chooseLang } from "@/lib/cardNewsStore";

/**
 * 영어 홈. 한국어 홈과 같은 생성 흐름을 쓰되, 결과 언어를 English 로 맞춰 두고
 * `/loading?lang=en` 으로 넘긴다. 화면 번역만으로는 결과가 한국어라 외국인에게
 * 쓸모가 없었다(DEVLOG 2026-11-11). 그래서 이 화면은 결과 언어까지 바꾼다.
 */
export default function EnHome() {
  const router = useRouter();
  const [query, setQuery] = useState("");

  useEffect(() => {
    chooseLang("en");
    // 주소에 언어가 없는 화면(미리보기·내 카드뉴스)이 영어 UI 를 그리도록 기억한다.
    document.cookie = "lang_pref=en; path=/; max-age=31536000; samesite=lax";
  }, []);

  const handleGenerate = () => {
    if (!query.trim()) return;
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    const urls = query.match(urlRegex);
    const extractedUrl = urls ? urls[0] : "";
    const extractedKeyword = query.replace(urlRegex, "").trim();
    const params = new URLSearchParams({ keyword: extractedKeyword, lang: "en" });
    if (extractedUrl) params.append("url", extractedUrl);
    router.push(`/loading?${params.toString()}`);
  };

  return (
    <>
      <header className="fixed top-0 w-full z-50 bg-surface/80 backdrop-blur-xl border-b border-white/8">
        <div className="flex justify-between items-center gap-2 px-4 md:px-12 h-16 w-full max-w-7xl mx-auto">
          <Link href="/en" className="flex items-center gap-2 md:gap-2.5 hover:opacity-80 transition-opacity whitespace-nowrap">
            <div className="w-8 h-8 rounded-xl cta-gradient flex items-center justify-center">
              <span translate="no" className="material-symbols-outlined notranslate text-white text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                auto_awesome
              </span>
            </div>
            <span className="font-korean-bold text-base md:text-lg text-white tracking-tight">CardGen AI</span>
          </Link>
          <nav className="flex items-center gap-5 md:gap-8">
            <Link className="text-white/50 font-medium hover:text-primary transition-colors text-sm" href="/my">My cards</Link>
            <Link className="text-white/50 font-medium hover:text-primary transition-colors text-sm" href="/?lang=ko" prefetch={false}>한국어</Link>
          </nav>
        </div>
      </header>

      <main className="pt-16">
        <section className="relative min-h-[100svh] flex flex-col items-center justify-center text-center px-6 overflow-hidden">
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full opacity-30"
              style={{ background: "radial-gradient(circle, rgba(59,130,246,0.4) 0%, transparent 65%)", filter: "blur(80px)" }} />
            <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full opacity-20"
              style={{ background: "radial-gradient(circle, rgba(5,102,217,0.5) 0%, transparent 65%)", filter: "blur(80px)" }} />
          </div>

          <div className="relative z-10 w-full max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel mb-6">
              <span className="w-2 h-2 rounded-full bg-primary"></span>
              <span className="text-white/70 text-xs font-medium">Powered by Gemini · Live search</span>
            </div>

            <h1 className="font-korean-bold text-[38px] md:text-[72px] leading-[1.15] text-white mb-6">
              <span className="text-primary">Instagram carousels</span>
              <br />
              <span className="text-white/60 text-[28px] md:text-[48px]">from one article, up to 7 slides</span>
            </h1>

            <p className="text-white/60 text-base md:text-lg max-w-2xl mx-auto leading-relaxed mb-10">
              Enter a keyword to search the latest news, or paste an article URL
              and we read it to build your carousel in one go.
            </p>

            <div className="relative w-full max-w-2xl mx-auto">
              <div className="relative flex items-center glass-panel p-2 rounded-2xl border border-white/10 hover:border-primary/40 transition-colors"
                style={{ boxShadow: "0 0 40px rgba(59,130,246,0.12)" }}>
                <span translate="no" className="material-symbols-outlined notranslate ml-2 md:ml-4 text-primary/70">search</span>
                <input
                  className="w-full min-w-0 bg-transparent border-none focus:ring-0 text-white placeholder-white/30 px-1.5 md:px-4 py-3 outline-none text-[15px]"
                  placeholder="Keyword or article URL"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                />
                <button
                  onClick={handleGenerate}
                  disabled={!query.trim()}
                  className="cta-gradient text-white px-4 md:px-7 py-3 rounded-xl font-korean-bold text-sm hover:brightness-110 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap flex-shrink-0"
                >
                  Create
                </button>
              </div>
              <p className="text-white/30 text-xs mt-2 text-center leading-relaxed">
                e.g. “fall fashion trends”, “Seoul pop-up stores” — paste an article URL to use only that article.
              </p>
              <LangPicker label="Card language" />
              <TonePicker en />
              <TemplatePicker en />
            </div>

            <div className="flex justify-center gap-8 md:gap-16 mt-14">
              {[
                { value: "1080px", label: "Slide width" },
                { value: "1350px", label: "Slide height" },
                { value: "7", label: "Max slides" },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="font-korean-bold text-2xl md:text-3xl text-primary">{stat.value}</div>
                  <div className="text-white/40 text-xs mt-1">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-24 px-6 md:px-12 max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-korean-bold text-3xl md:text-5xl text-white mb-4">Made for Instagram</h2>
            <p className="text-white/50 text-base max-w-xl mx-auto">
              One thing, done properly: carousel posts sized for the Instagram feed.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { num: "01", icon: "edit", title: "Enter and pick a design", desc: "Type a keyword or article URL, then choose a card design.", color: "from-sky-500 to-blue-600" },
              { num: "02", icon: "neurology", title: "AI builds it", desc: "We read the article or search for facts, then lay out 5–7 slides.", color: "from-blue-500 to-blue-700" },
              { num: "03", icon: "download", title: "Save as PNG", desc: "Download the slides, copy the caption, and post.", color: "from-blue-600 to-indigo-800" },
            ].map((step) => (
              <div key={step.num} className="glass-panel p-8 border border-white/8 text-center">
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center mx-auto mb-5 shadow-lg`}>
                  <span translate="no" className="material-symbols-outlined notranslate text-white text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>{step.icon}</span>
                </div>
                <div className="text-primary/40 font-mono text-xs font-bold mb-2">{step.num}</div>
                <h3 className="font-korean-bold text-white text-xl mb-3">{step.title}</h3>
                <p className="text-white/50 text-sm leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
          <ul className="mt-14 max-w-xl mx-auto space-y-3">
            {[
              "Searches the latest articles by keyword",
              "Reads the full text when you paste an article URL",
              "Cover, detail and closing slides composed automatically",
              "Caption, hashtags and source written for you",
              "Save each slide as PNG, or all as a ZIP",
              "Free, no sign-up",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 text-white/70 text-sm">
                <span translate="no" className="material-symbols-outlined notranslate flex-shrink-0 text-[20px] leading-none" style={{ color: "#D1F9FF" }}>check</span>
                {item}
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t border-white/5 bg-surface-container-lowest py-10">
        <div className="flex flex-col md:flex-row justify-between items-center px-6 md:px-12 gap-4 max-w-7xl mx-auto">
          <span className="font-korean-bold text-white text-base">CardGen AI</span>
          <p className="text-white/30 text-xs">© 2026 CardGen AI. Powered by Gemini.</p>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            <Link className="text-white/30 hover:text-white/60 transition-colors text-xs" href="/en/about">About</Link>
            <Link className="text-white/30 hover:text-white/60 transition-colors text-xs" href="/en/guide">Guide</Link>
            <Link className="text-white/30 hover:text-white/60 transition-colors text-xs" href="/en/privacy">Privacy</Link>
            <Link className="text-white/30 hover:text-white/60 transition-colors text-xs" href="/terms">Terms</Link>
            <Link className="text-white/30 hover:text-white/60 transition-colors text-xs" href="/?lang=ko" prefetch={false}>한국어</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
