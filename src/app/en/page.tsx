import type { Metadata } from "next";
import EnHome from "./EnHome";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const TITLE = `${SITE_NAME} · Instagram Carousel Maker`;
const DESCRIPTION =
  "Turn a keyword or one article URL into a 5–7 slide Instagram carousel (1080×1350) with caption and hashtags. Free, no sign-up.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: {
    canonical: `${SITE_URL}/en`,
    languages: { ko: SITE_URL, en: `${SITE_URL}/en` },
  },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_US",
    url: `${SITE_URL}/en`,
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function EnPage() {
  return <EnHome />;
}
