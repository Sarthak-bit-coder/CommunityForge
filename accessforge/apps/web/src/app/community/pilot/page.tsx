import type { Metadata } from "next";
import { CommunityPilot } from "@/components/community/CommunityPilot";
import { PageHeader } from "@/components/ui/PageHeader";
import { findNavItem } from "@/lib/navigation";

const item = findNavItem("/community/pilot");

export const metadata: Metadata = { title: item.heading ?? item.label };

export default function Page() {
  return (
    <>
      <PageHeader title={item.heading ?? item.label} eyebrow="Community">
        What neighbors and local news have posted, who gets alerts and how, and what the numbers can
        and cannot tell you.
      </PageHeader>
      <CommunityPilot />
    </>
  );
}
