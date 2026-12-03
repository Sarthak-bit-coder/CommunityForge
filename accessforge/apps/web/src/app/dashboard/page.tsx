import type { Metadata } from "next";
import { CombinedDashboard } from "@/components/dashboard/CombinedDashboard";
import { PageHeader } from "@/components/ui/PageHeader";
import { findNavItem } from "@/lib/navigation";

const item = findNavItem("/dashboard");

export const metadata: Metadata = { title: item.heading ?? item.label };

export default function Page() {
  return (
    <>
      <PageHeader title={item.heading ?? item.label} eyebrow="CommunityForge">
        What neighbors and the community have reported across both apps, and a link to every page.
        These are public counts, not official records.
      </PageHeader>
      <CombinedDashboard />
    </>
  );
}
