import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/community/PasswordReset";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Choose a new password" };

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  return (
    <>
      <PageHeader title="Choose a new password" eyebrow="Account" />
      <Suspense fallback={<p role="status">Loading…</p>}>
        {searchParams.then(({ token }) =>
          typeof token === "string" && token.length > 0 ? (
            <ResetPasswordForm token={token} />
          ) : (
            <p role="alert">
              This reset link is incomplete.{" "}
              <Link href="/account/forgot" className="af-link">
                Ask for a new link
              </Link>
              .
            </p>
          ),
        )}
      </Suspense>
    </>
  );
}
