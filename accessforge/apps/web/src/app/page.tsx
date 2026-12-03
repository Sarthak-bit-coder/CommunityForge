import { preconnect } from "react-dom";
import { AppDoors } from "@/components/home/AppDoors";
import { CommunityOverview } from "@/components/home/CommunityOverview";
import { HeroGlow } from "@/components/home/HeroGlow";
import { HomeTabs } from "@/components/home/HomeTabs";
import { RoutesOverview } from "@/components/home/RoutesOverview";
import { ScrollProgress } from "@/components/motion/ScrollProgress";
import { Badge } from "@/components/ui/Badge";
import { basemap } from "@/lib/basemap";
import { findNavItem } from "@/lib/navigation";

const item = findNavItem("/");

// The three kinds of information on this site, in the same tones every page uses.
const EVIDENCE_KINDS = [
  {
    label: "Verified",
    tone: "success",
    text: "A trained reviewer checked the report and confirmed it.",
  },
  {
    label: "Unverified",
    tone: "warning",
    text: "Reported by the community or mapped in OpenStreetMap, not yet checked.",
  },
  {
    label: "Modeled estimate",
    tone: "modeled",
    text: "Calculated by the Routes engine. A projection, not a measurement.",
  },
] as const;

function EvidenceKey() {
  return (
    <section
      aria-labelledby="evidence-heading"
      className="mt-16 rounded-2xl border border-line bg-surface/70 p-5 sm:p-6"
    >
      <h2 id="evidence-heading" className="text-sm font-bold text-ink">
        How to read what you see
      </h2>
      <dl className="mt-4 grid gap-5 sm:grid-cols-3">
        {EVIDENCE_KINDS.map((kind) => (
          <div key={kind.label} className="flex flex-col gap-2">
            <dt>
              <Badge label={kind.label} tone={kind.tone} />
            </dt>
            <dd className="text-sm leading-relaxed text-muted">{kind.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// The Routes tab's map tiles come from here; connecting during HTML parse saves a round trip later.
const TILE_ORIGIN = new URL(basemap(process.env.NEXT_PUBLIC_MAPTILER_KEY).styleUrl).origin;

export default function HomePage() {
  preconnect(TILE_ORIGIN, { crossOrigin: "anonymous" });
  return (
    // data-page opts the home page out of the lively text styles in globals.css.
    <div data-page="overview" className="flex flex-col">
      <ScrollProgress />

      {/* Home: what CommunityForge is, a door into each app, then both apps as tabs. */}
      <section
        aria-labelledby="home-heading"
        className="relative isolate pt-6 pb-20 lg:pt-12 lg:pb-24"
      >
        <HeroGlow />
        <div className="mx-auto max-w-5xl lg:max-w-none">
          <p className="af-eyebrow af-rise">CommunityForge · Fremont</p>
          <h1
            id="home-heading"
            className="af-display af-rise mt-6 max-w-4xl text-[2.75rem] leading-[1] [animation-delay:80ms] sm:text-6xl lg:text-[4.75rem]"
          >
            {item.heading ?? item.label}
          </h1>
          <p className="af-rise mt-7 max-w-2xl text-lg leading-relaxed text-muted [animation-delay:160ms] sm:text-xl">
            Two apps, one site. <strong className="font-semibold text-ink">Community</strong> tells
            neighbors about incidents, lost and found items and local news.{" "}
            <strong className="font-semibold text-ink">Routes</strong> helps planners choose the
            sidewalk repairs that reconnect the most trips. Pick one to start.
          </p>
          <div className="mt-12">
            <AppDoors />
          </div>
        </div>
      </section>

      <HomeTabs panels={{ community: <CommunityOverview />, routes: <RoutesOverview /> }} />

      <EvidenceKey />
    </div>
  );
}
