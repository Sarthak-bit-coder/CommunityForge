"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import type { CommunityPilotData } from "@/components/community/CommunityPilot";
import { useCommunity } from "@/components/community/useCommunity";
import { CountUp } from "@/components/motion/CountUp";
import { SpotlightCard } from "@/components/motion/SpotlightCard";
import { Badge } from "@/components/ui/Badge";
import { GROUP_SECTION, NAV_GROUPS, NAV_ITEMS, NAV_SECTIONS } from "@/lib/navigation";
import { fetchSummary, type ReportSummary } from "@/lib/reports-api";

const CHANNEL_LABELS = {
  email: "Email",
  sms: "SMS text",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
} as const;

type Tile = readonly [label: string, value: number, note: string];

function Tiles({ tiles }: { readonly tiles: readonly Tile[] }) {
  return (
    <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {tiles.map(([label, value, note]) => (
        <SpotlightCard key={label} className="rounded-lg border border-line bg-surface p-4">
          <dt className="text-sm font-medium text-muted">{label}</dt>
          <dd className="mt-1 text-3xl font-bold text-ink">
            <CountUp value={value} />
          </dd>
          <dd className="mt-1 text-sm text-muted">{note}</dd>
        </SpotlightCard>
      ))}
    </dl>
  );
}

function LoadFailed({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry: () => void;
}) {
  return (
    <div role="alert" className="mt-4">
      <p>{message}</p>
      <button type="button" className="af-button-secondary mt-3" onClick={onRetry}>
        Retry
      </button>
    </div>
  );
}

function Loading({ what }: { readonly what: string }) {
  return (
    <p role="status" className="mt-4 text-muted">
      Loading {what}…
    </p>
  );
}

function Side({
  id,
  title,
  detailHref,
  detailLabel,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly detailHref: string;
  readonly detailLabel: string;
  readonly children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id={id} className="af-h2">
          {title}
        </h2>
        <Link href={detailHref} className="af-link inline-flex min-h-11 items-center">
          {detailLabel}
        </Link>
      </div>
      {children}
    </section>
  );
}

function CommunitySide() {
  const { data, error, reload } = useCommunity<CommunityPilotData>("/pilot");
  return (
    <Side
      id="board-community-heading"
      title="Community"
      detailHref="/community/pilot"
      detailLabel="Community dashboard"
    >
      {error ? (
        <LoadFailed message={error} onRetry={reload} />
      ) : !data ? (
        <Loading what="community counts" />
      ) : (
        <>
          <Tiles
            tiles={[
              ["Incidents", data.incidents.total, "Every incident on the map, open or resolved."],
              ["Still open", data.incidents.open, "Not yet marked resolved."],
              ["Last 30 days", data.incidents.last_30_days, "Posted in the past month."],
              [
                "Lost and found",
                data.lost_found.lost_open + data.lost_found.found_open,
                `${data.lost_found.closed} reunited or closed.`,
              ],
              ["Members", data.members, "Accounts that get local alerts."],
            ]}
          />
          <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
            <span className="font-semibold text-ink">Alerts sent by</span>
            {(Object.keys(CHANNEL_LABELS) as (keyof typeof CHANNEL_LABELS)[]).map((key) => (
              <Badge
                key={key}
                label={`${CHANNEL_LABELS[key]} ${data.channels[key] ? "on" : "off"}`}
                tone={data.channels[key] ? "success" : "neutral"}
              />
            ))}
          </p>
        </>
      )}
    </Side>
  );
}

function RoutesSide() {
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchSummary(controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        setSummary(response.data);
        setError("");
      })
      .catch(() => {
        // The service's own message can be misleading here (a 404 reads "Report not found").
        if (!controller.signal.aborted)
          setError("Could not load the barrier counts. The Routes service may be offline.");
      });
    return () => controller.abort();
  }, [attempt]);

  const state = summary?.by_state;
  return (
    <Side
      id="board-routes-heading"
      title="Routes"
      detailHref="/pilot"
      detailLabel="Pilot dashboard"
    >
      {error ? (
        <LoadFailed message={error} onRetry={() => setAttempt((value) => value + 1)} />
      ) : !summary || !state ? (
        <Loading what="barrier report counts" />
      ) : (
        <Tiles
          tiles={[
            ["Reports received", summary.total, "Barrier reports from the community."],
            ["Verified", state.confirmed ?? 0, "A reviewer confirmed the barrier."],
            ["Waiting for review", state.unverified ?? 0, "Unverified until a reviewer checks."],
            [
              "Repairs planned or done",
              (state.repair_planned ?? 0) + (state.repair_completed ?? 0),
              "Not yet verified as resolved.",
            ],
            ["Resolved", state.resolved ?? 0, "Marked resolved after follow-up."],
          ]}
        />
      )}
    </Side>
  );
}

/** Every page, by app, so nothing in either app is more than one link away from the board. */
function AllPages() {
  const lists = [
    ...NAV_SECTIONS.map((section) => ({
      id: section.id,
      title: `${section.label} pages`,
      groups: NAV_GROUPS.filter((group) => GROUP_SECTION[group] === section.id),
    })),
    {
      id: "shared",
      title: "For both apps",
      groups: NAV_GROUPS.filter((group) => GROUP_SECTION[group] === "all"),
    },
  ];
  return (
    <section aria-labelledby="board-pages-heading">
      <h2 id="board-pages-heading" className="af-h2">
        Every page in both apps
      </h2>
      <div className="mt-4 grid gap-8 md:grid-cols-3">
        {lists.map((list) => (
          <div key={list.id}>
            <h3 className="text-sm font-bold text-ink">{list.title}</h3>
            <ul className="mt-2 border-t-2 border-ink">
              {NAV_ITEMS.filter((item) => list.groups.includes(item.group)).map((item) => (
                <li key={item.href} className="border-b border-line">
                  <Link
                    href={item.href}
                    className="flex min-h-11 items-center py-2 font-semibold text-ink transition-colors hover:text-accent"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/** Public counts and every page from both apps on one page. Counts only: no names or contacts. */
export function CombinedDashboard() {
  return (
    <div className="space-y-12">
      <CommunitySide />
      <RoutesSide />
      <AllPages />
    </div>
  );
}
