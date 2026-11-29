"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useCommunity } from "@/components/community/useCommunity";
import { INPUT_CLASS } from "@/components/report/ReportField";
import { Notice } from "@/components/ui/Notice";
import type { AdminSession } from "@/lib/admin-api";
import { communityRequest } from "@/lib/community-api";
import { CommunityAdmin } from "./CommunityAdmin";
import { RoutesAdmin } from "./RoutesAdmin";

const TABS = [
  { id: "community", label: "Community" },
  { id: "routes", label: "Routes" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** One admin area for both apps: sign in with an authenticator code, then pick a side. */
export function AdminArea() {
  const { data: session, error, reload } = useCommunity<AdminSession>("/admin/session");
  const [tab, setTab] = useState<Tab>("community");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const tabRefs = useRef<Record<Tab, HTMLButtonElement | null>>({ community: null, routes: null });

  if (error) return <p role="alert">{error}</p>;
  if (!session) return <p role="status">Checking your admin sign-in…</p>;

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setProblem("");
    try {
      await communityRequest("/admin/login", {
        body: { username: form.get("username"), code: form.get("code") },
      });
      reload();
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await communityRequest("/admin/logout", { body: {} }).catch(() => undefined);
    reload();
  }

  // Arrow keys move between tabs, as the ARIA tabs pattern expects.
  function moveTab(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = TABS[(TABS.findIndex((item) => item.id === tab) + 1) % TABS.length]!.id;
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  if (!session.admin)
    return (
      <div className="max-w-prose space-y-5">
        {session.configured ? null : (
          <Notice label="Admin sign-in is not set up" tone="warning">
            No admin is set up on this server yet. In <code>community/</code>, run{" "}
            <code>python authenticator.py YourName</code>. It adds your secret to <code>.env</code>{" "}
            and saves a QR code in <code>instance/admin_qr/</code>. Scan it into an authenticator
            app, then restart the service.
          </Notice>
        )}
        <form onSubmit={signIn} aria-label="Admin sign-in" className="af-panel space-y-4 p-5">
          <div>
            <label htmlFor="admin-username" className="font-medium text-ink">
              Admin name
            </label>
            <input
              id="admin-username"
              name="username"
              autoComplete="username"
              required
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="admin-code" className="font-medium text-ink">
              6-digit code from your authenticator app
            </label>
            <input
              id="admin-code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{6,7}"
              required
              className={`${INPUT_CLASS} max-w-40 tabular-nums tracking-[0.2em]`}
            />
          </div>
          <button type="submit" disabled={busy} className="af-button-primary">
            {busy ? "Checking…" : "Sign in as admin"}
          </button>
        </form>
        {problem ? (
          <p role="alert" className="font-medium text-warning">
            {problem}
          </p>
        ) : null}
      </div>
    );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted">
          Signed in as admin <span className="font-semibold text-ink">{session.admin}</span>. Every
          change is logged with your name.
        </p>
        <button type="button" onClick={signOut} className="af-button-secondary">
          Sign out of admin
        </button>
      </div>
      <div
        role="tablist"
        aria-label="Admin sections"
        className="inline-grid grid-cols-2 gap-1 rounded-xl border border-line bg-surface p-1 shadow-card"
      >
        {TABS.map((item) => {
          const selected = tab === item.id;
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[item.id] = node;
              }}
              type="button"
              role="tab"
              id={`admin-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`admin-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onKeyDown={moveTab}
              onClick={() => setTab(item.id)}
              className={`min-h-11 min-w-36 rounded-lg px-5 font-semibold transition-colors duration-150 ${
                selected ? "bg-ink text-surface" : "text-muted hover:bg-canvas hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel"
        id={`admin-panel-${tab}`}
        aria-labelledby={`admin-tab-${tab}`}
        tabIndex={0}
      >
        {tab === "community" ? <CommunityAdmin /> : <RoutesAdmin />}
      </div>
    </div>
  );
}
