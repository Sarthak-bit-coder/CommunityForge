// Admin calls. Community admin lives on the community service (/api/community/admin/*);
// Routes admin lives on the Routes API (/api/admin/*) and trusts the single sign-in cookie the
// community service sets once an admin signs in. Neither cookie is readable from here.

import type { BarrierType, VerificationState } from "./barriers";

export type AdminSession = { readonly admin: string | null; readonly configured: boolean };

export type CommunityOverview = {
  readonly admin: string;
  readonly members: number;
  readonly reviewers: number;
  readonly channels: Readonly<Record<"email" | "sms" | "whatsapp" | "telegram", boolean>>;
  readonly ai_engine: string;
  readonly news: {
    readonly sources: Readonly<Record<string, boolean>>;
    readonly checked: number;
    readonly last_poll: string | null;
    readonly last_error: string | null;
    readonly poll_minutes: number;
    readonly recent: readonly {
      readonly title: string;
      readonly url: string;
      readonly source: string | null;
      readonly outcome: string;
    }[];
  };
  readonly announcements: readonly {
    readonly id: number;
    readonly title: string;
    readonly body: string;
    readonly priority: "normal" | "urgent";
    readonly zip: string | null;
    readonly author: string | null;
    readonly active: boolean;
    readonly created_at: string | null;
  }[];
};

export type MemberRole = {
  readonly name: string;
  readonly email: string;
  readonly role: "member" | "reviewer";
};

export type AdminReport = {
  readonly id: string;
  readonly type: BarrierType;
  readonly state: VerificationState;
  readonly description: string;
  readonly created_at: string;
  readonly hidden_at: string | null;
  readonly hidden_reason: string | null;
};

export type AuditEntry = {
  readonly id: string;
  readonly report_id: string;
  readonly reviewer_id: string;
  readonly from_state: VerificationState;
  readonly to_state: VerificationState;
  readonly reason: string;
  readonly reviewed_at: string;
};

export type FeedbackEntry = {
  readonly id: string;
  readonly topic: string;
  readonly message: string;
  readonly created_at: string;
};

const REQUEST_TIMEOUT_MS = 15_000;

/** Calls the Routes admin API and returns its `data`, or throws a readable Error. */
export async function routesAdmin<T>(
  path: string,
  init: { readonly method?: string; readonly body?: unknown; readonly signal?: AbortSignal } = {},
): Promise<T> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`/api/admin${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: init.body === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
      cache: "no-store",
    });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new Error("Cannot reach the Routes service. It may not be running.");
  }
  if (response.status === 401 || response.status === 403)
    throw new Error("Your admin sign-in has ended. Sign in again.");
  if (!response.ok) throw new Error("The Routes service could not complete this request.");
  if (response.status === 204) return undefined as T;
  return ((await response.json()) as { data: T }).data;
}
