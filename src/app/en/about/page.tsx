import type { Metadata } from "next";
import Link from "next/link";
import InfoPage, { Section } from "@/components/InfoPage";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `About · ${SITE_NAME}`,
  description: "A free tool that turns a keyword or one article URL into an Instagram carousel (1080×1350).",
  alternates: { canonical: `${SITE_URL}/en/about`, languages: { ko: `${SITE_URL}/about`, en: `${SITE_URL}/en/about` } },
};

export default function EnAboutPage() {
  return (
    <InfoPage
      en
      title="About"
      lead={`${SITE_NAME} is a free tool that turns a keyword or one article URL into an Instagram carousel. It started with MICE (exhibitions, conventions, tourism) news and now works for any topic — tech, beauty, travel, food and more. It is made for PR staff, news and info accounts, and shop and event operators.`}
    >
      <Section title="What it does">
        <ul>
          <li><strong>Gathers material</strong> — enter a keyword and it searches recent coverage; paste an article URL and it reads that article.</li>
          <li><strong>Writes the cards</strong> — a cover plus 5–7 slides, an Instagram caption and hashtags, rewritten in its own words rather than copied. Choose a tone: News, Guide, Promo or Casual.</li>
          <li><strong>Applies a design</strong> — your chosen template and colours at 1080×1350 (4:5), the size that does not get cropped in the Instagram feed.</li>
          <li><strong>Adds photos</strong> — photo templates get a fitting photo per slide from free photo sites with clear commercial licences.</li>
          <li><strong>Downloads</strong> — each slide as PNG, or the whole set as one ZIP.</li>
          <li><strong>Two languages</strong> — cards and captions can be made in Korean or English. English cards are based on the latest English-language coverage.</li>
        </ul>
      </Section>

      <Section title="Principles">
        <ul>
          <li>Article sentences are never copied as-is; facts are rewritten in new sentences.</li>
          <li>Direct quotes are kept under 15 words, at most once per set.</li>
          <li>Press photos and paid stock are not used. Only photos with a clear free licence, with the photographer credited.</li>
          <li>Facts that cannot be confirmed in the source material are not invented.</li>
          <li>The source is named in the caption, with its link appended.</li>
        </ul>
      </Section>

      <Section title="Is it free?">
        <p>
          Yes. No sign-up, and results are stored only in your browser. See the{" "}
          <Link href="/en/guide">guide</Link> for how to make, edit and download cards, and the{" "}
          <Link href="/en/privacy">privacy policy</Link> for what data is handled.
        </p>
      </Section>
    </InfoPage>
  );
}
