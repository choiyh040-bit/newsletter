import type { Metadata } from "next";
import InfoPage, { Section } from "@/components/InfoPage";
import { ADSENSE_CLIENT, CONTACT_EMAIL, SITE_NAME, SITE_URL } from "@/lib/site";

/**
 * 영어 개인정보처리방침. 한국어 원본(`/privacy`)의 사실을 그대로 옮긴 요약이다.
 * 다루는 정보가 달라지면 한국어 원본과 이 페이지를 함께 고친다.
 * 광고 항목은 애드센스 번호가 있을 때만 나온다(한국어 원본과 같은 기준).
 */
export const metadata: Metadata = {
  title: `Privacy Policy · ${SITE_NAME}`,
  description: "What information CardGen AI handles, where it goes, and how long it is kept.",
  alternates: { canonical: `${SITE_URL}/en/privacy`, languages: { ko: `${SITE_URL}/privacy`, en: `${SITE_URL}/en/privacy` } },
};

export default function EnPrivacyPage() {
  const ads = Boolean(ADSENSE_CLIENT);
  return (
    <InfoPage
      en
      title="Privacy Policy"
      lead={`${SITE_NAME} (the "service") handles only the information it needs. There is no sign-up or login, and the service does not directly collect personal details such as your name or contact information.`}
    >
      <Section title="1. Information handled and why">
        <ul>
          <li><strong>Keyword or article URL you enter</strong> — sent to the server and to AI (Google Gemini) to write the cards. If you paste an article URL, the server reads that article. Not stored on the server.</li>
          <li><strong>Results, design choices, photos you upload</strong> — stored only in your browser (localStorage), never sent to the server.</li>
          <li><strong>Photo search terms</strong> — sent to photo sites to find slide photos. Not stored on the server.</li>
          <li><strong>Feedback board nickname and posts</strong> — public to everyone, stored as GitHub issues. Kept until the operator deletes them; contact us to request deletion.</li>
          <li><strong>IP address when posting feedback</strong> — used only to prevent rapid repeat posting, kept as a hash in server memory for 10 minutes.</li>
          <li><strong>Access logs</strong> (IP address, browser type, time) — recorded automatically by the hosting provider (Vercel) for error checking and abuse prevention, deleted after the provider&apos;s retention period. Visit statistics use Vercel Web Analytics without cookies, and the part of the URL after &quot;?&quot; (such as your keyword) is stripped before sending.</li>
        </ul>
      </Section>

      <Section title="2. Third-party services">
        <p>
          The service uses Google Gemini (card writing and search), free photo sites (slide photos),
          Vercel (hosting and visit statistics) and GitHub (feedback board storage). Most of these
          providers are outside Korea, and their own privacy policies apply to the data they receive.
        </p>
      </Section>

      {ads && (
        <Section title="3. Cookies and advertising">
          <p>
            This service shows Google AdSense ads. Google and its partners may use cookies to show ads
            based on your visits to this and other sites. You can opt out of personalised advertising in{" "}
            <a href="https://adssettings.google.com" target="_blank" rel="noreferrer">Google Ads Settings</a>,
            and you can block or delete cookies in your browser settings.
          </p>
        </Section>
      )}

      <Section title={ads ? "4. Deleting browser-stored data" : "3. Deleting browser-stored data"}>
        <p>
          Results and design choices live in your browser&apos;s localStorage. Clearing site data in your
          browser deletes them. Download PNG or ZIP files first if you want to keep your cards.
        </p>
      </Section>

      <Section title={ads ? "5. Children" : "4. Children"}>
        <p>The service is not directed at children under 14, and does not knowingly collect their information.</p>
      </Section>

      <Section title={ads ? "6. Contact" : "5. Contact"}>
        <p>
          For privacy questions, email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </Section>

      <Section title={ads ? "7. Changes" : "6. Changes"}>
        <p>
          If this policy changes, the updated version will be posted on this page. The Korean version
          at <a href="/privacy">/privacy</a> is the original; this English page is a faithful summary of it.
        </p>
      </Section>
    </InfoPage>
  );
}
