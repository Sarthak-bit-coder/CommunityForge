import type { Metadata } from "next";
import { AdminArea } from "@/components/admin/AdminArea";
import { PageHeader } from "@/components/ui/PageHeader";
import { findNavItem } from "@/lib/navigation";

const item = findNavItem("/admin");

export const metadata: Metadata = { title: item.label };

export default function Page() {
  return (
    <>
      <PageHeader title="Admin" eyebrow="Both apps">
        Announcements and local news for Community; reviewers, report moderation, review decisions
        and pilot feedback for Routes. Signed in with your authenticator code.
      </PageHeader>
      <AdminArea />
    </>
  );
}
