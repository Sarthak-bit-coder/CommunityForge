"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { INPUT_CLASS } from "@/components/report/ReportField";
import { Badge } from "@/components/ui/Badge";
import { Notice } from "@/components/ui/Notice";
import {
  routesAdmin,
  type AdminReport,
  type AuditEntry,
  type FeedbackEntry,
  type MemberRole,
} from "@/lib/admin-api";
import { BARRIER_TYPE_LABELS, STATE_DISPLAY } from "@/lib/barriers";
import { communityRequest, timeAgo } from "@/lib/community-api";

type Result = { readonly ok: boolean; readonly text: string } | null;
type Loaded<T> = { readonly data: T | null; readonly error: string };

/** Loads one Routes admin list; `attempt` reloads it after a change. */
function useRoutesAdmin<T>(path: string, attempt: number): Loaded<T> {
  const [state, setState] = useState<Loaded<T>>({ data: null, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    routesAdmin<T>(path, { signal: controller.signal }).then(
      (data) => setState({ data, error: "" }),
      (reason: unknown) => {
        if (!controller.signal.aborted)
          setState({ data: null, error: reason instanceof Error ? reason.message : "Failed." });
      },
    );
    return () => controller.abort();
  }, [path, attempt]);
  return state;
}

function Loading<T>({
  loaded,
  what,
  children,
}: {
  readonly loaded: Loaded<T>;
  readonly what: string;
  readonly children: (data: T) => ReactNode;
}) {
  if (loaded.error)
    return (
      <div className="mt-5">
        <Notice label={`${what} unavailable`} tone="warning">
          {loaded.error}
        </Notice>
      </div>
    );
  if (!loaded.data)
    return (
      <p role="status" className="mt-5 text-muted">
        Loading {what.toLowerCase()}…
      </p>
    );
  return <>{children(loaded.data)}</>;
}

/** Who may review, which reports the public sees, and the decision trail. */
export function RoutesAdmin() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [members, setMembers] = useState<readonly MemberRole[] | null>(null);
  const [hiding, setHiding] = useState<string | null>(null);
  const reports = useRoutesAdmin<readonly AdminReport[]>("/reports", attempt);
  const audit = useRoutesAdmin<readonly AuditEntry[]>("/reviews", attempt);
  const feedback = useRoutesAdmin<readonly FeedbackEntry[]>("/feedback", attempt);

  async function run(task: () => Promise<string>) {
    setBusy(true);
    setResult(null);
    try {
      setResult({ ok: true, text: await task() });
      setAttempt((value) => value + 1);
    } catch (failure) {
      setResult({ ok: false, text: failure instanceof Error ? failure.message : "Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function search(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    await run(async () => {
      const found = await communityRequest<MemberRole[]>(
        `/admin/members?q=${encodeURIComponent(query.trim())}`,
      );
      setMembers(found);
      return `${found.length} member${found.length === 1 ? "" : "s"} found.`;
    });
  }

  function setRole(member: MemberRole, role: MemberRole["role"]) {
    void run(async () => {
      const updated = await communityRequest<MemberRole>("/admin/members/role", {
        body: { email: member.email, role },
      });
      setMembers(
        (list) => list?.map((item) => (item.email === updated.email ? updated : item)) ?? null,
      );
      return role === "reviewer"
        ? `${member.name} can now verify barrier reports.`
        : `${member.name} is no longer a reviewer.`;
    });
  }

  function hide(event: FormEvent<HTMLFormElement>, report: AdminReport) {
    event.preventDefault();
    const reason = String(new FormData(event.currentTarget).get("reason") ?? "");
    void run(async () => {
      await routesAdmin(`/reports/${report.id}/hide`, { body: { reason } });
      setHiding(null);
      return "Report hidden from the public. It stays here with your reason.";
    });
  }

  function unhide(report: AdminReport) {
    void run(async () => {
      await routesAdmin(`/reports/${report.id}/unhide`, { body: {} });
      return "Report is public again.";
    });
  }

  return (
    <div className="space-y-12">
      {result ? (
        <p
          role={result.ok ? "status" : "alert"}
          className={`font-medium ${result.ok ? "text-ink" : "text-warning"}`}
        >
          {result.text}
        </p>
      ) : null}

      <section aria-labelledby="reviewers-heading">
        <h2 id="reviewers-heading" className="af-h2">
          Reviewers
        </h2>
        <p className="mt-3 max-w-prose text-muted">
          Reviewers verify barrier reports and record repair steps, signed in with their own
          CommunityForge account. Find a member by name or email.
        </p>
        <form onSubmit={search} role="search" className="mt-5 flex flex-wrap items-end gap-3">
          <div className="min-w-64 flex-1">
            <label htmlFor="member-search" className="font-medium text-ink">
              Name or email
            </label>
            <input
              id="member-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className={INPUT_CLASS}
            />
          </div>
          <button type="submit" disabled={busy} className="af-button-secondary">
            Find members
          </button>
        </form>
        {members && members.length > 0 ? (
          <ul className="mt-5 border-t-2 border-ink">
            {members.map((member) => (
              <li
                key={member.email}
                className="flex flex-wrap items-center justify-between gap-4 border-b border-line py-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{member.name}</p>
                  <p className="text-sm break-all text-muted">{member.email}</p>
                </div>
                <div className="flex items-center gap-4">
                  <Badge
                    label={member.role === "reviewer" ? "Reviewer" : "Member"}
                    tone={member.role === "reviewer" ? "success" : "neutral"}
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      setRole(member, member.role === "reviewer" ? "member" : "reviewer")
                    }
                    className="af-button-secondary"
                  >
                    {member.role === "reviewer" ? "Remove reviewer" : "Make reviewer"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section aria-labelledby="moderation-heading">
        <h2 id="moderation-heading" className="af-h2">
          Barrier reports
        </h2>
        <p className="mt-3 max-w-prose text-muted">
          Hide spam or duplicates from every public list and count. Hidden reports stay here with
          your reason, and you can make them public again.
        </p>
        <Loading loaded={reports} what="Reports">
          {(rows) =>
            rows.length === 0 ? (
              <p className="mt-5 text-muted">No barrier reports yet.</p>
            ) : (
              <ul className="mt-5 border-t-2 border-ink">
                {rows.map((report) => (
                  <li key={report.id} className="border-b border-line py-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 max-w-prose">
                        <p className="font-semibold text-ink">
                          {BARRIER_TYPE_LABELS[report.type]}{" "}
                          <span className="font-normal text-muted">
                            · {STATE_DISPLAY[report.state].label} · {timeAgo(report.created_at)}
                          </span>
                        </p>
                        <p className="mt-1 break-words text-ink">{report.description}</p>
                        {report.hidden_at ? (
                          <p className="mt-2 text-sm text-muted">
                            <Badge label="Hidden" tone="warning" /> {report.hidden_reason}
                          </p>
                        ) : null}
                      </div>
                      {report.hidden_at ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => unhide(report)}
                          className="af-button-secondary"
                        >
                          Make public
                        </button>
                      ) : hiding !== report.id ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setHiding(report.id)}
                          className="af-button-secondary"
                        >
                          Hide…
                        </button>
                      ) : null}
                    </div>
                    {hiding === report.id ? (
                      <form
                        onSubmit={(event) => hide(event, report)}
                        aria-label="Hide this report"
                        className="mt-3 flex flex-wrap items-end gap-3"
                      >
                        <div className="min-w-64 flex-1">
                          <label htmlFor={`hide-${report.id}`} className="font-medium text-ink">
                            Why hide it? (kept on record)
                          </label>
                          <input
                            id={`hide-${report.id}`}
                            name="reason"
                            required
                            maxLength={2000}
                            className={INPUT_CLASS}
                          />
                        </div>
                        <button type="submit" disabled={busy} className="af-button-primary">
                          Hide report
                        </button>
                        <button
                          type="button"
                          onClick={() => setHiding(null)}
                          className="af-button-secondary"
                        >
                          Cancel
                        </button>
                      </form>
                    ) : null}
                  </li>
                ))}
              </ul>
            )
          }
        </Loading>
      </section>

      <section aria-labelledby="audit-heading" className="grid gap-10 lg:grid-cols-2">
        <div>
          <h2 id="audit-heading" className="af-h2">
            Review decisions
          </h2>
          <Loading loaded={audit} what="Review decisions">
            {(rows) =>
              rows.length === 0 ? (
                <p className="mt-5 text-muted">No reviews recorded yet.</p>
              ) : (
                <ol className="mt-5 border-t-2 border-ink">
                  {rows.map((entry) => (
                    <li key={entry.id} className="border-b border-line py-3">
                      <p className="font-semibold text-ink">
                        {STATE_DISPLAY[entry.from_state].label} →{" "}
                        {STATE_DISPLAY[entry.to_state].label}
                      </p>
                      <p className="mt-1 text-ink">{entry.reason}</p>
                      <p className="mt-1 text-sm break-all text-muted">
                        Reviewer {entry.reviewer_id} · {timeAgo(entry.reviewed_at)}
                      </p>
                    </li>
                  ))}
                </ol>
              )
            }
          </Loading>
        </div>
        <div>
          <h2 className="af-h2">Pilot feedback</h2>
          <Loading loaded={feedback} what="Feedback">
            {(rows) =>
              rows.length === 0 ? (
                <p className="mt-5 text-muted">
                  No feedback yet. It comes from the Pilot dashboard.
                </p>
              ) : (
                <ol className="mt-5 border-t-2 border-ink">
                  {rows.map((entry) => (
                    <li key={entry.id} className="border-b border-line py-3">
                      <Badge label={entry.topic} tone="info" />
                      <p className="mt-1 whitespace-pre-line text-ink">{entry.message}</p>
                      <p className="mt-1 text-sm text-muted">{timeAgo(entry.created_at)}</p>
                    </li>
                  ))}
                </ol>
              )
            }
          </Loading>
        </div>
      </section>
    </div>
  );
}
