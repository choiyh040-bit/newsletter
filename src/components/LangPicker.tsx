"use client";

import { chooseLang, useDesignChoice } from "@/lib/cardNewsStore";
import { DEFAULT_LANG, LANGS } from "@/lib/lang";

/**
 * 결과 언어 고르기. 화면 언어가 아니라 만들어지는 카드·캡션의 언어다.
 * 영어 화면(`/en`)에서는 처음부터 English 가 골라진 상태로 들어온다.
 */
export default function LangPicker({ label = "결과 언어" }: { label?: string }) {
  const design = useDesignChoice();
  const current = design.lang ?? DEFAULT_LANG;

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-center gap-1.5 md:gap-2" role="radiogroup" aria-label={label}>
        <span className="text-white/50 text-xs font-korean-bold mr-1 whitespace-nowrap">{label}</span>
        {LANGS.map((l) => {
          const on = l.id === current;
          return (
            <button
              key={l.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => chooseLang(l.id)}
              className={`px-3 md:px-3.5 py-1.5 rounded-full text-xs font-korean-bold border transition-colors whitespace-nowrap ${
                on ? "border-primary/70 bg-primary/15 text-white" : "border-white/12 text-white/55 hover:text-white/80"
              }`}
            >
              {l.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
