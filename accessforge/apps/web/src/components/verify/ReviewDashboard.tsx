"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LiveReports } from "@/components/barriers/ReportsExplorer";
import { fetchAccess } from "@/lib/review-api";
import { FieldChecklist, type FieldVisit } from "./FieldChecklist";
import { ReviewForm } from "./ReviewForm";

/**
 * Public visitors get the read-only queue; reviewers also get decisions. Reviewers sign in with
 * their CommunityForge account (an admin grants the role), not a separate key.
 */
export function ReviewDashboard() {
  const [access, setAccess] = useState<"loading" | "reviewer" | "member" | "visitor">("loading");
  const [reviewerId, setReviewerId] = useState<string | null>(null);
  const reviewer = access === "reviewer" ? reviewerId : null;
  const [visits, setVisits] = useState<readonly FieldVisit[]>([]);
  const remove = (id: string) => setVisits((items) => items.filter((item) => item.id !== id));
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetchAccess(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setAccess(result.kind);
        setReviewerId(result.kind === "reviewer" ? result.id : null);
      })
      .catch(() => undefined); // Aborted on unmount; the visitor stays read-only.
    return () => controller.abort();
  }, []);

  return (
    <>
      <aside
        aria-labelledby="review-access-heading"
        className="print:hidden mb-6 rounded-lg border border-warning bg-warning-soft p-4 text-ink"
      >
        <h2 id="review-access-heading" className="font-semibold">
          {reviewer ? "Signed in as a reviewer" : "Read-only verification dashboard"}
        </h2>
        {reviewer ? (
          <p className="break-words">
            Reviewer ID {reviewer}. Select a pending report to verify or reject it, or change the
            status filter to record the next repair step for a verified report. Each decision is
            recorded with your ID, your reason, and the time. Sign out from{" "}
            <Link href="/account" className="af-link">
              Account
            </Link>
            .
          </p>
        ) : access === "member" ? (
          <p>
            You are signed in, but your account doesn&apos;t have reviewer access yet. An admin can
            grant it from the Admin page. Until then you can inspect reports here.
          </p>
        ) : (
          <>
            <p>
              Anyone can inspect reports here. Only reviewers can verify or reject them, so approve
              and reject controls are hidden until a reviewer signs in.
            </p>
            <Link href="/account" className="af-button-primary mt-3">
              Sign in with your CommunityForge account
            </Link>
          </>
        )}
        <p className="mt-3">
          Pending reports await verification. Verified reports have been confirmed by a reviewer.
          Rejected reports were not accepted by a reviewer. Verified barriers then move through
          repair planned, repair completed, and resolved; resolved needs a follow-up site visit.
          These records are not official inspections or City repair records.
        </p>
      </aside>
      <p role="status" className="print:hidden mb-4 font-medium text-ink">
        {notice}
      </p>
      {reviewer && <FieldChecklist visits={visits} remove={remove} />}
      <div className={reviewer ? "print:hidden" : undefined}>
        <LiveReports
          initialFilter={{ type: "all", state: "unverified" }}
          review={
            reviewer
              ? (report, reload) => (
                  <>
                    {report.state === "unverified" && (
                      <button
                        type="button"
                        className="af-button-secondary mb-3"
                        disabled={visits.some((item) => item.id === report.id)}
                        onClick={() =>
                          setVisits((items) =>
                            items.some((item) => item.id === report.id)
                              ? items
                              : [
                                  ...items,
                                  { id: report.id, type: report.type, location: report.location },
                                ],
                          )
                        }
                      >
                        {visits.some((item) => item.id === report.id)
                          ? "Added to checklist"
                          : "Add to field checklist"}
                      </button>
                    )}
                    <ReviewForm
                      key={report.id}
                      report={report}
                      onReviewed={(message) => {
                        remove(report.id);
                        setNotice(message);
                        reload();
                      }}
                    />
                  </>
                )
              : undefined
          }
        />
      </div>
    </>
  );
}
