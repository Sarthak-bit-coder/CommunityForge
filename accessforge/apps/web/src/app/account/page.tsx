import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountPanel } from "@/components/community/AccountPanel";
import { PageHeader } from "@/components/ui/PageHeader";
import { findNavItem } from "@/lib/navigation";

const item = findNavItem("/account");

export const metadata: Metadata = { title: item.label };

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ google?: string | string[] }>;
}) {
  return (
    <>
      <PageHeader title={item.heading ?? item.label} eyebrow="Account">
        {item.description}
      </PageHeader>
      <Suspense fallback={<p role="status">Loading your account…</p>}>
        {searchParams.then(({ google }) => (
          <AccountPanel googleProblem={typeof google === "string" ? google : undefined} />
        ))}
      </Suspense>
    </>
  );
}
