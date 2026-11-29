import type { Metadata } from "next";
import { GoogleFinish } from "@/components/community/GoogleFinish";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Finish signing up" };

export default function Page() {
  return (
    <>
      <PageHeader title="One more step" eyebrow="Account">
        Google confirmed your email. Add your ZIP code so we can send you alerts for your
        neighborhood.
      </PageHeader>
      <GoogleFinish />
    </>
  );
}
