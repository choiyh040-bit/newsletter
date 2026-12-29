import type { Metadata } from "next";
import Link from "next/link";
import InfoPage, { Section } from "@/components/InfoPage";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Guide & FAQ · ${SITE_NAME}`,
  description: "How to make, edit and download Instagram carousels, with frequently asked questions.",
  alternates: { canonical: `${SITE_URL}/en/guide`, languages: { ko: `${SITE_URL}/guide`, en: `${SITE_URL}/en/guide` } },
};

const FAQ: { q: string; a: string }[] = [
  { q: "How long does it take?", a: "Usually 15–40 seconds, in two steps: gathering material, then writing the cards. It can take longer when there is a lot to search or the service is busy." },
  { q: "How many slides do I get?", a: "5–7 slides including the cover. In the preview you can add or remove slides, up to 8." },
  { q: "Keyword or article URL — which is better?", a: "Paste an article URL when you want that specific article turned into cards. Enter a keyword when you have a topic and want the latest coverage gathered for you; one searched article is attached as the source." },
  { q: "Can I make cards in English?", a: "Yes. Choose English as the card language, or start from the English home page. English cards search the latest English-language articles and the caption and hashtags are written in English too." },
  { q: "The text is wrong. Do I have to start over?", a: "No. Edit directly in the preview: one line in the editor is one line on the card. Wrap words in *asterisks* for accent colour and ==double equals== for a highlighter. Always check numbers and dates against the source before posting." },
  { q: "Where are my results stored?", a: "Only in the browser you are using. They do not appear on other devices or browsers, and clearing browser data deletes them. Download PNG or ZIP files to keep them." },
  { q: "Can I change the design after generating?", a: "Yes. Template, colours and alignment can be changed in the preview without touching the text. Your last design choice is remembered for next time." },
  { q: "Does it cost anything?", a: "No. It is free and needs no sign-up." },
];

export default function EnGuidePage() {
  return (
    <InfoPage en title="Guide & FAQ" lead="How to make, polish and download a carousel from a keyword or one article URL.">
      <Section title="Steps">
        <ol>
          <li><strong>Pick a language and tone</strong> — Korean or English cards; News for industry updates, Guide for tips, Promo for events and shops, Casual for fashion, beauty and cafés.</li>
          <li><strong>Pick a design</strong> — template and colours under the input box. Photo templates also fetch photos.</li>
          <li><strong>Enter a keyword or article URL</strong> — for example <code>fall fashion trends</code>, or paste an article link. Press Create.</li>
          <li><strong>Wait</strong> — progress is shown while material is gathered and cards are written.</li>
          <li><strong>Check and edit</strong> — flip through the preview and adjust text, slide count, design and photos.</li>
          <li><strong>Download</strong> — one slide as PNG, or the whole set as a ZIP.</li>
          <li><strong>Copy the caption</strong> — caption, hashtags, source and photo credits, ready to paste into your post.</li>
        </ol>
      </Section>

      <Section title="Frequently asked questions">
        <div className="space-y-6">
          {FAQ.map(({ q, a }) => (
            <div key={q}>
              <h3 className="font-korean-bold text-white text-base mb-1.5">Q. {q}</h3>
              <p>{a}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="More">
        <p>
          Our principles are on the <Link href="/en/about">about page</Link>, and data handling is in the{" "}
          <Link href="/en/privacy">privacy policy</Link>.
        </p>
      </Section>
    </InfoPage>
  );
}
