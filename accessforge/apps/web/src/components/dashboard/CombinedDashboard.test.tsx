import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { CommunityPilotData } from "@/components/community/CommunityPilot";
import { axeViolations } from "@/test/axe";
import { CombinedDashboard } from "./CombinedDashboard";

const COMMUNITY: CommunityPilotData = {
  incidents: {
    total: 5,
    open: 3,
    last_30_days: 4,
    by_source: { community: 2, news: 3 },
    by_category: { Fire: 1 },
    first_at: null,
    last_at: null,
  },
  lost_found: { lost_open: 1, found_open: 2, closed: 4 },
  members: 9,
  alerts: { email: 8, sms: 1, whatsapp: 0, telegram: 2 },
  channels: { email: true, sms: false, whatsapp: false, telegram: true },
  news: { sources: { google: true }, last_poll: null },
  ai_engine: "Ollama (free, local)",
};

const SUMMARY = {
  total: 12,
  first_report_at: null,
  last_report_at: null,
  by_state: { confirmed: 4, unverified: 6, repair_planned: 1, repair_completed: 0, resolved: 1 },
  by_type: {},
};

afterEach(() => vi.unstubAllGlobals());

it("shows both apps' public counts and a link to every page", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url === "/api/community/pilot"
        ? Response.json(COMMUNITY)
        : url === "/api/reports/summary"
          ? Response.json({ data: SUMMARY })
          : Response.json({ error: "No route" }, { status: 404 }),
    ),
  );
  const { container } = render(<CombinedDashboard />);
  expect(await screen.findByText("Every incident on the map, open or resolved.")).toBeVisible();
  expect(await screen.findByText("Barrier reports from the community.")).toBeVisible();
  expect(screen.getByText("WhatsApp off")).toBeVisible();
  expect(screen.getByRole("link", { name: "Lost and found" })).toHaveAttribute(
    "href",
    "/lost-found",
  );
  expect(screen.getByRole("link", { name: "Repair planner" })).toHaveAttribute("href", "/planner");
  expect(screen.getByRole("link", { name: "Account" })).toHaveAttribute("href", "/account");
  expect(await axeViolations(container)).toEqual([]);
});

it("keeps one app working when the other service is down", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url === "/api/community/pilot"
        ? Response.json(COMMUNITY)
        : Response.json({ error: "down" }, { status: 500 }),
    ),
  );
  render(<CombinedDashboard />);
  expect(await screen.findByText("Every incident on the map, open or resolved.")).toBeVisible();
  expect(await screen.findByRole("button", { name: "Retry" })).toBeVisible();
});
