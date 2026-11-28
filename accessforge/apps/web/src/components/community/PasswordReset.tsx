"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { communityRequest } from "@/lib/community-api";
import { formBody, Message, TextField, type Result } from "./AccountPanel";

async function submit(
  path: string,
  body: unknown,
  setResult: (result: Result) => void,
  setBusy: (busy: boolean) => void,
): Promise<{ message?: string } | null> {
  setBusy(true);
  setResult(null);
  try {
    return await communityRequest<{ message?: string }>(path, { body });
  } catch (failure) {
    setResult({
      ok: false,
      text: failure instanceof Error ? failure.message : "Please try again.",
    });
    return null;
  } finally {
    setBusy(false);
  }
}

/** Step 1: ask for a reset link. The reply is the same whether or not the email has an account. */
export function ForgotPasswordForm() {
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reply = await submit("/forgot", formBody(event.currentTarget), setResult, setBusy);
    if (reply?.message) setResult({ ok: true, text: reply.message });
  }

  return (
    <div className="max-w-prose space-y-5">
      <form onSubmit={onSubmit} aria-label="Reset your password" className="af-panel space-y-4 p-5">
        <TextField prefix="forgot" name="email" label="Email" type="email" autoComplete="email" />
        <button type="submit" disabled={busy} className="af-button-primary">
          {busy ? "Sending…" : "Send reset link"}
        </button>
      </form>
      <Message result={result} />
      <Link href="/account" className="af-link inline-flex min-h-11 items-center">
        Back to sign in
      </Link>
    </div>
  );
}

/** Step 2: choose a new password from the emailed link. Success signs the member in. */
export function ResetPasswordForm({ token }: { readonly token: string }) {
  const router = useRouter();
  const [result, setResult] = useState<Result>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reply = await submit(
      "/reset",
      { ...formBody(event.currentTarget), token },
      setResult,
      setBusy,
    );
    if (reply) router.push("/account");
  }

  return (
    <div className="max-w-prose space-y-5">
      <form
        onSubmit={onSubmit}
        aria-label="Choose a new password"
        className="af-panel space-y-4 p-5"
      >
        <TextField
          prefix="reset"
          name="password"
          label="New password (at least 8 characters)"
          type="password"
          autoComplete="new-password"
        />
        <TextField
          prefix="reset"
          name="confirm"
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
        />
        <button type="submit" disabled={busy} className="af-button-primary">
          {busy ? "Saving…" : "Save password and sign in"}
        </button>
      </form>
      <Message result={result} />
      <Link href="/account/forgot" className="af-link inline-flex min-h-11 items-center">
        Ask for a new link
      </Link>
    </div>
  );
}
