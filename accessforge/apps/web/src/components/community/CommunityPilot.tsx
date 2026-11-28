"use client";

import Link from "next/link";
import { CountUp } from "@/components/motion/CountUp";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { CountTable } from "@/components/pilot/PilotDashboard";
import { Badge } from "@/components/ui/Badge";
import { timeAgo } from "@/lib/community-api";
import { useCommunity } from "./useCommunity";

export type CommunityPilotData = {
  readonly incidents: {
    readonly total: number;
    readonly open: number;
    readonly last_30_days: number;
    readonly by_source: Readonly<Record<string, number>>;
    readonly by_category: Readonly<Record<string, number>>;
    readonly first_at: string | null;
    readonly last_at: string | null;
  };
  readonly lost_found: {
    readonly lost_open: number;
    readonly found_open: number;
    readonly closed: number;
  };
  readonly members: number;
  readonly alerts: Readonly<Record<"email" | "sms" | "whatsapp" | "telegram", number>>;
  readonly channels: Readonly<Record<"email" | "sms" | "whatsapp" | "telegram", boolean>>;
  readonly news: {
    readonly sources: Readonly<Record<string, boolean>>;
    readonly last_poll: string | null;
  };
  readonly ai_engine: string;
};

const SOURCE_LABELS: Record<string, string> = {
  community: "Posted by neighbors",
  news: "Read from local news",
  whatsapp: "Sent to the WhatsApp bot",
};
const CHANNEL_LABELS = {
  email: "Email",
  sms: "SMS text",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
};
const NEWS_LABELS: Record<string, string> = {
  google: "Google News",
  gdelt: "GDELT",
  rss: "Local RSS feeds",
  newsapi: "NewsAPI",
};

function day(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString("en-US", { dateStyle: "medium" }) : "None yet";
}

/** Public counts for the Community side, in the same shape as the Routes pilot dashboard. */
export function CommunityPilot() {
  const { data, error, reload } = useCommunity<CommunityPilotData>("/pilot");

  if (error)
    return (
      <div role="alert">
        <p>{error}</p>
        <button type="button" className="af-button-secondary mt-3" onClick={reload}>
          Retry
        </button>
      </div>
    );
  if (!data)
    return (
      <p role="status" className="text-muted">
        Loading community counts…
      </p>
    );

  const { incidents, lost_found: lostFound } = data;
  const subscribed = Object.values(data.alerts).reduce((sum, count) => sum + count, 0);

  return (
    <div className="space-y-10">
      <section aria-labelledby="community-counts-heading">
        <h2 id="community-counts-heading" className="af-h2">
          Posts and members
        </h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {(
            [
              ["Incidents", incidents.total, "Every incident on the map, open or resolved."],
              ["Still open", incidents.open, "Not yet marked resolved."],
              ["Last 30 days", incidents.last_30_days, "Posted in the past month."],
              [
                "Lost and found",
                lostFound.lost_open + lostFound.found_open,
                `${lostFound.closed} reunited or closed.`,
              ],
              ["Members", data.members, "Accounts that get local alerts."],
            ] as const
          ).map(([label, value, note]) => (
            <SpotlightCard key={label} className="rounded-lg border border-line bg-surface p-4">
              <dt className="text-sm font-medium text-muted">{label}</dt>
              <dd className="mt-1 text-3xl font-bold text-ink">
                <CountUp value={value} />
              </dd>
              <dd className="mt-1 text-sm text-muted">{note}</dd>
            </SpotlightCard>
          ))}
        </dl>
        {incidents.total === 0 ? (
          <p className="mt-4 text-muted">
            Nothing has been posted yet.{" "}
            <Link href="/incidents/report" className="font-semibold text-accent underline">
              Report the first incident
            </Link>
            .
          </p>
        ) : null}
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          <CountTable
            caption="Incidents by where they came from"
            unit="Incidents"
            total={incidents.total}
            rows={Object.entries(incidents.by_source).map(
              ([key, count]) => [SOURCE_LABELS[key] ?? key, count] as const,
            )}
          />
          <CountTable
            caption="Incidents by kind"
            unit="Incidents"
            total={incidents.total}
            rows={Object.entries(incidents.by_category).sort((a, b) => b[1] - a[1])}
          />
          <CountTable
            caption="Members getting alerts by"
            unit="Members"
            total={subscribed}
            rows={(Object.keys(CHANNEL_LABELS) as (keyof typeof CHANNEL_LABELS)[]).map(
              (key) => [CHANNEL_LABELS[key], data.alerts[key]] as const,
            )}
          />
        </div>
      </section>

      <section aria-labelledby="community-provenance-heading">
        <h2 id="community-provenance-heading" className="af-h2">
          Where the data comes from
        </h2>
        <dl className="mt-3 grid max-w-prose grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="font-semibold text-ink">Neighbors</dt>
          <dd>
            Posts from members on this site. <Badge label="Unverified" tone="warning" /> Nobody
            checks them before they appear.
          </dd>
          <dt className="font-semibold text-ink">Local news</dt>
          <dd>
            Read automatically from{" "}
            {Object.entries(data.news.sources)
              .filter(([, on]) => on)
              .map(([key]) => NEWS_LABELS[key] ?? key)
              .join(", ") || "no sources"}
            . Last checked {data.news.last_poll ? timeAgo(data.news.last_poll) : "not yet"}.
          </dd>
          <dt className="font-semibold text-ink">AI reader</dt>
          <dd>
            {data.ai_engine} sorts news articles and WhatsApp messages into incidents. It can be
            wrong; each news incident links to its article.
          </dd>
          <dt className="font-semibold text-ink">First post</dt>
          <dd>{day(incidents.first_at)}</dd>
          <dt className="font-semibold text-ink">Latest post</dt>
          <dd>{day(incidents.last_at)}</dd>
          <dt className="font-semibold text-ink">Alerts sent by</dt>
          <dd className="flex flex-wrap gap-x-4 gap-y-1">
            {(Object.keys(CHANNEL_LABELS) as (keyof typeof CHANNEL_LABELS)[]).map((key) => (
              <Badge
                key={key}
                label={`${CHANNEL_LABELS[key]} ${data.channels[key] ? "on" : "off"}`}
                tone={data.channels[key] ? "success" : "neutral"}
              />
            ))}
          </dd>
        </dl>
      </section>

      <section aria-labelledby="community-limits-heading">
        <h2 id="community-limits-heading" className="af-h2">
          Method and limits
        </h2>
        <ul className="mt-3 max-w-prose list-disc space-y-1 pl-5">
          <li>Counts show what people posted or the news reported, not how often things happen.</li>
          <li>One event can appear more than once, from a neighbor and from the news.</li>
          <li>Incidents leave the open count when someone marks them resolved, which can lag.</li>
          <li>Personal details are never counted or shown here.</li>
          <li>This site does not call for help. In an emergency, call 911.</li>
        </ul>
      </section>
    </div>
  );
}
