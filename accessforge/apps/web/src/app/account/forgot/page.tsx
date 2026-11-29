import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/community/PasswordReset";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Forgot password" };

export default function Page() {
  return (
    <>
      <PageHeader title="Forgot your password?" eyebrow="Account">
        Enter the email on your account and we will send a link to choose a new password. The link
        works for one hour.
      </PageHeader>
      <ForgotPasswordForm />
    </>
  );
}
