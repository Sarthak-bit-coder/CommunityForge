import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Accessibility" };

export default function AccessibilityPage() {
  return (
    <>
      <PageHeader title="Accessibility" eyebrow="Both apps">
        We aim for CommunityForge, both Community and Routes, to meet WCAG 2.2 Level AA. It is early
        in development and has not been audited yet.
      </PageHeader>
      <div className="space-y-5">
        <Card title="What we do">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Every map, diagram, and chart has an equivalent list or table, including the incident
              map and the barrier map.
            </li>
            <li>The site works with a keyboard, with a visible focus indicator.</li>
            <li>Color is never the only way we show meaning; every status also has a word.</li>
            <li>We respect your reduced-motion setting.</li>
            <li>Form errors are written out and announced to screen readers.</li>
            <li>
              Body text uses Atkinson Hyperlegible, a typeface designed for readers with low vision.
            </li>
            <li>
              Neighborhood alerts can reach you by email, SMS, WhatsApp or Telegram, so you do not
              need to open this site to get them.
            </li>
          </ul>
        </Card>
        <Card title="How we check">
          <ul className="list-disc space-y-1 pl-5">
            <li>Automated axe checks run on every page at phone, tablet, and desktop widths.</li>
            <li>
              Automated checks cannot find every problem. Testing with screen readers and with
              people who use assistive technology has not been done yet and is required before
              public launch.
            </li>
          </ul>
        </Card>
        <Card title="Reporting a problem">
          <p>
            Use the feedback form on the{" "}
            <Link href="/pilot" className="af-link">
              pilot dashboard
            </Link>{" "}
            and choose “Accessibility problem” as the topic. Feedback is anonymous, so we cannot
            reply; please leave out personal details.
          </p>
        </Card>
      </div>
    </>
  );
}
