"use client";

import { useState, type FormEvent } from "react";
import { useCommunity } from "@/components/community/useCommunity";
import { INPUT_CLASS } from "@/components/report/ReportField";
import { Badge } from "@/components/ui/Badge";
import type { CommunityOverview } from "@/lib/admin-api";
import { communityRequest, timeAgo } from "@/lib/community-api";

type Result = { readonly ok: boolean; readonly text: string } | null;

const CHANNEL_LABELS = { email: "Email", sms: "SMS", whatsapp: "WhatsApp", telegram: "Telegram" };
const SOURCE_LABELS: Record<string, string> = {
  google: "Google News",
  gdelt: "GDELT",
  rss: "Local RSS feeds",
  newsapi: "NewsAPI",
};

function Status({ result }: { readonly result: Result }) {
  if (!result) return null;
  return (
    <p
      role={result.ok ? "status" : "alert"}
      className={`font-medium ${result.ok ? "text-ink" : "text-warning"}`}
    >
      {result.text}
    </p>
  );
}

/** Announcements, the news check, and how the neighborhood service is set up. */
export function CommunityAdmin() {
  const { data, error, reload } = useCommunity<CommunityOverview>("/admin/overview");
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);

  if (error) return <p role="alert">{error}</p>;
  if (!data) return <p role="status">Loading the community overview…</p>;

  async function act(path: string, body: unknown, after?: () => void) {
    setBusy(true);
    setResult(null);
    try {
      const reply = await communityRequest<{ message: string }>(path, { body });
      setResult({ ok: true, text: reply.message });
      after?.();
      reload();
    } catch (failure) {
      setResult({ ok: false, text: failure instanceof Error ? failure.message : "Try again." });
    } finally {
      setBusy(false);
    }
  }

  function post(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    void act(
      "/admin/announcements",
      {
        title: fields.get("title"),
        body: fields.get("body"),
        priority: fields.get("priority"),
        zip: fields.get("zip"),
      },
      () => form.reset(),
    );
  }

  const active = data.announcements.filter((item) => item.active);

  return (
    <div className="space-y-12">
      <Status result={result} />
      <section aria-labelledby="community-glance-heading">
        <h2 id="community-glance-heading" className="af-h2">
          At a glance
        </h2>
        <dl className="mt-5 grid gap-x-10 gap-y-5 border-t-2 border-ink pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-sm font-medium text-muted">Members</dt>
            <dd className="mt-1 text-3xl font-bold text-ink tabular-nums">{data.members}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted">Routes reviewers</dt>
            <dd className="mt-1 text-3xl font-bold text-ink tabular-nums">{data.reviewers}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted">AI that reads news and WhatsApp</dt>
            <dd className="mt-2 font-semibold text-ink">{data.ai_engine}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-muted">Alert channels</dt>
            <dd className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {(Object.keys(CHANNEL_LABELS) as (keyof typeof CHANNEL_LABELS)[]).map((key) => (
                <Badge
                  key={key}
                  label={`${CHANNEL_LABELS[key]} ${data.channels[key] ? "on" : "off"}`}
                  tone={data.channels[key] ? "success" : "neutral"}
                />
              ))}
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="updates-heading" className="grid gap-8 lg:grid-cols-[1fr_1fr]">
        <div>
          <h2 id="updates-heading" className="af-h2">
            Post an update
          </h2>
          <form onSubmit={post} aria-label="Post an update" className="af-panel mt-5 space-y-4 p-5">
            <div>
              <label htmlFor="update-title" className="font-medium text-ink">
                Title
              </label>
              <input
                id="update-title"
                name="title"
                required
                maxLength={160}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="update-body" className="font-medium text-ink">
                Message
              </label>
              <textarea
                id="update-body"
                name="body"
                required
                rows={4}
                className={`${INPUT_CLASS} min-h-28`}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="update-priority" className="font-medium text-ink">
                  Priority
                </label>
                <select id="update-priority" name="priority" className="af-select mt-1">
                  <option value="normal">Normal</option>
                  <option value="urgent">Urgent (marked URGENT in alerts)</option>
                </select>
              </div>
              <div>
                <label htmlFor="update-zip" className="font-medium text-ink">
                  Only for ZIP code (optional)
                </label>
                <input
                  id="update-zip"
                  name="zip"
                  inputMode="numeric"
                  autoComplete="off"
                  className={INPUT_CLASS}
                />
              </div>
            </div>
            <button type="submit" disabled={busy} className="af-button-primary">
              Post and send alerts
            </button>
          </form>
        </div>
        <div>
          <h2 className="af-h2">Live updates</h2>
          {active.length === 0 ? (
            <p className="mt-5 text-muted">No updates are live. Neighbors see the newest first.</p>
          ) : (
            <ul className="mt-5 border-t-2 border-ink">
              {active.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 border-b border-line py-4"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-ink">
                      {item.title}{" "}
                      {item.priority === "urgent" ? <Badge label="Urgent" tone="warning" /> : null}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {item.zip ? `ZIP ${item.zip}` : "Everyone"} · {item.author ?? "admin"} ·{" "}
                      {timeAgo(item.created_at)}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void act(`/admin/announcements/${item.id}/archive`, {})}
                    className="af-button-secondary shrink-0"
                    aria-label={`Archive ${item.title}`}
                  >
                    Archive
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section aria-labelledby="news-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="news-heading" className="af-h2">
            Local news
          </h2>
          <button
            type="button"
            disabled={busy}
            onClick={() => void act("/admin/news/poll", {})}
            className="af-button-primary"
          >
            Check news now
          </button>
        </div>
        <p className="mt-3 max-w-prose text-muted">
          {data.news.last_poll
            ? `Last checked ${timeAgo(data.news.last_poll)}. `
            : "Not checked since the service started. "}
          {data.news.poll_minutes > 0
            ? `Checks run every ${data.news.poll_minutes} minutes. `
            : "Automatic checks are off. "}
          {data.news.checked} articles read so far.
        </p>
        {data.news.last_error ? (
          <p role="alert" className="mt-2 font-medium text-warning">
            Last check failed: {data.news.last_error}
          </p>
        ) : null}
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
          {Object.entries(data.news.sources).map(([key, on]) => (
            <Badge
              key={key}
              label={`${SOURCE_LABELS[key] ?? key} ${on ? "on" : "off"}`}
              tone={on ? "success" : "neutral"}
            />
          ))}
        </p>
        {data.news.recent.length > 0 ? (
          <ul className="mt-5 border-t-2 border-ink">
            {data.news.recent.map((item) => (
              <li
                key={item.url}
                className="flex items-baseline justify-between gap-4 border-b border-line py-3"
              >
                <a
                  href={item.url}
                  className="af-link min-w-0"
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {item.title}
                </a>
                <Badge
                  label={item.outcome === "resolution" ? "Resolved" : "New incident"}
                  tone={item.outcome === "resolution" ? "success" : "warning"}
                />
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
