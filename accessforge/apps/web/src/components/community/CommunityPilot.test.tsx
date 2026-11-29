import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { axeViolations } from "@/test/axe";
import { CommunityPilot, type CommunityPilotData } from "./CommunityPilot";

const DATA: CommunityPilotData = {
  incidents: {
    total: 5,
    open: 3,
    last_30_days: 4,
    by_source: { community: 2, news: 3 },
    by_category: { Fire: 1, "Traffic crash": 4 },
    first_at: "2026-11-01T10:00:00",
    last_at: "2026-11-27T10:00:00",
  },
  lost_found: { lost_open: 1, found_open: 2, closed: 4 },
  members: 9,
  alerts: { email: 8, sms: 1, whatsapp: 0, telegram: 2 },
  channels: { email: true, sms: true, whatsapp: false, telegram: true },
  news: { sources: { google: true, gdelt: true, rss: false }, last_poll: null },
  ai_engine: "Ollama (free, local)",
};

afterEach(() => vi.unstubAllGlobals());

it("shows public counts, their sources and limits without personal data", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url === "/api/community/pilot"
        ? Response.json(DATA)
        : Response.json({ error: "No route" }, { status: 404 }),
    ),
  );
  const { container } = render(<CommunityPilot />);
  expect(await screen.findByRole("heading", { name: "Posts and members" })).toBeVisible();
  expect(
    screen.getByRole("region", { name: /Incidents by where they came from/ }),
  ).toHaveTextContent("Read from local news");
  expect(screen.getByText(/Google News, GDELT/)).toBeVisible();
  expect(screen.getByText(/In an emergency, call 911/)).toBeVisible();
  expect(await axeViolations(container)).toEqual([]);
});

it("offers a retry when the service is down", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ error: "down" }, { status: 500 })),
  );
  render(<CommunityPilot />);
  expect(await screen.findByRole("button", { name: "Retry" })).toBeVisible();
});
