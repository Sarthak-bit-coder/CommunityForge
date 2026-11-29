"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { communityRequest, type Session } from "@/lib/community-api";
import { ChannelFields, formBody, Message, TextField, type Result } from "./AccountPanel";
import { useCommunity } from "./useCommunity";

type Profile = { readonly email: string; readonly name: string };

/** Last step of a first Google sign-in: the neighborhood needs a ZIP code before the account exists. */
export function GoogleFinish() {
  const router = useRouter();
  const profile = useCommunity<Profile>("/google/profile");
  const me = useCommunity<Session>("/me");
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);

  if (profile.error)
    return (
      <p role="alert">
        {profile.error}{" "}
        <Link href="/account" className="af-link">
          Go to Account
        </Link>
      </p>
    );
  if (me.error) return <p role="alert">{me.error}</p>;
  if (!profile.data || !me.data) return <p role="status">Loading your Google account…</p>;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      const reply = await communityRequest<{ next?: string }>("/google/finish", {
        body: formBody(event.currentTarget),
      });
      const next =
        reply.next?.startsWith("/") && !reply.next.startsWith("//") ? reply.next : "/account";
      router.push(next);
    } catch (failure) {
      setResult({
        ok: false,
        text: failure instanceof Error ? failure.message : "Please try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-prose space-y-5">
      <form onSubmit={onSubmit} aria-label="Finish signing up" className="af-panel space-y-4 p-5">
        <p className="text-muted">Signing up as {profile.data.email}</p>
        <TextField
          prefix="google"
          name="name"
          label="Name"
          defaultValue={profile.data.name}
          autoComplete="name"
        />
        <TextField
          prefix="google"
          name="zip"
          label="ZIP code (for local alerts)"
          autoComplete="postal-code"
        />
        <TextField
          prefix="google"
          name="phone"
          label="Mobile with country code (optional)"
          type="tel"
          autoComplete="tel"
        />
        <ChannelFields session={me.data} />
        <button type="submit" disabled={busy} className="af-button-primary">
          {busy ? "Creating your account…" : "Create account"}
        </button>
      </form>
      <Message result={result} />
    </div>
  );
}
