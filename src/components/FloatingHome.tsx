"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEnUi } from "@/lib/uiLang";

export default function FloatingHome() {
  const pathname = usePathname();
  const en = useEnUi();
  // 메인 홈페이지에서는 렌더링하지 않음
  if (pathname === "/" || pathname === "/en") return null;

  return (
    <Link 
      href={en ? "/en" : "/"} 
      className="fixed bottom-8 right-8 z-[9999] bg-blue-600 hover:bg-blue-500 text-white p-4 rounded-full shadow-2xl flex items-center justify-center hover:scale-110 active:scale-95 transition-all duration-300 ring-4 ring-blue-500/30"
      title={en ? "Back to home" : "홈으로 돌아가기"}
    >
      <span translate="no" className="material-symbols-outlined notranslate text-3xl font-bold">home</span>
    </Link>
  );
}
