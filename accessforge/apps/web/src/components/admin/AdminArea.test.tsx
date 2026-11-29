import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AdminReport, CommunityOverview } from "@/lib/admin-api";
import { axeViolations } from "@/test/axe";
import { AdminArea } from "./AdminArea";

const OVERVIEW: CommunityOverview = {
  admin: "Maya",
  members: 12,
  reviewers: 2,
  channels: { email: true, sms: false, whatsapp: false, telegram: true },
  ai_engine: "Ollama (free, local)",
  news: {
    sources: { google: true, gdelt: true, rss: false, newsapi: false },
    checked: 40,
    last_poll: null,
    last_error: null,
    poll_minutes: 30,
    recent: [],
  },
  announcements: [
    {
      id: 3,
      title: "Water main",
      body: "Shut off",
      priority: "urgent",
      zip: "94538",
      author: "Maya",
      active: true,
      created_at: null,
    },
  ],
};
const REPORT: AdminReport = {
  id: "9b647da6-eae7-47f5-9e14-e5331217cffa",
  type: "obstruction",
  state: "unverified",
  description: "Buy cheap watches",
  created_at: "2026-11-28T10:00:00Z",
  hidden_at: null,
  hidden_reason: null,
};

type Call = { url: string; method: string; body: unknown };
let calls: Call[];
let admin: string | null;
let routesUp: boolean;

beforeEach(() => {
  calls = [];
  admin = null;
  routesUp = true;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      const body = init.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, method, body });
      if (url === "/api/community/admin/session") return Response.json({ admin, configured: true });
      if (url === "/api/community/admin/login") {
        if (body.code !== "123456")
          return Response.json({ error: "That name and code don't match." }, { status: 401 });
        admin = body.username;
        return Response.json({ admin });
      }
      if (url === "/api/community/admin/overview") return Response.json(OVERVIEW);
      if (url === "/api/community/admin/announcements")
        return Response.json({ message: "Update posted and sent to 12 members." }, { status: 201 });
      if (url.startsWith("/api/admin/")) {
        if (!routesUp) throw new TypeError("fetch failed");
        if (url.endsWith("/hide")) return new Response(null, { status: 204 });
        if (url === "/api/admin/reports") return Response.json({ data: [REPORT] });
        return Response.json({ data: [] });
      }
      return Response.json({ error: `No route for ${url}` }, { status: 404 });
    }),
  );
});
afterEach(() => vi.unstubAllGlobals());

async function signIn(user: ReturnType<typeof userEvent.setup>) {
  await user.type(await screen.findByLabelText("Admin name"), "Maya");
  await user.type(screen.getByLabelText("6-digit code from your authenticator app"), "123456");
  await user.click(screen.getByRole("button", { name: "Sign in as admin" }));
  return screen.findByRole("tablist", { name: "Admin sections" });
}

describe("AdminArea", () => {
  it("asks for the authenticator code and explains a wrong one", async () => {
    const user = userEvent.setup();
    const { container } = render(<AdminArea />);
    await user.type(await screen.findByLabelText("Admin name"), "Maya");
    await user.type(screen.getByLabelText("6-digit code from your authenticator app"), "000000");
    await user.click(screen.getByRole("button", { name: "Sign in as admin" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("don't match");
    expect(await axeViolations(container)).toEqual([]);
  });

  it("posts a community update after signing in", async () => {
    const user = userEvent.setup();
    const { container } = render(<AdminArea />);
    await signIn(user);
    expect(await screen.findByText("Ollama (free, local)")).toBeVisible();
    expect(screen.getByRole("button", { name: "Archive Water main" })).toBeVisible();
    expect(await axeViolations(container)).toEqual([]);

    const form = screen.getByRole("form", { name: "Post an update" });
    await user.type(within(form).getByLabelText("Title"), "Street fair");
    await user.type(within(form).getByLabelText("Message"), "Saturday 10-4");
    await user.click(within(form).getByRole("button", { name: "Post and send alerts" }));
    expect(await screen.findByRole("status")).toHaveTextContent("sent to 12 members");
    expect(calls.find((call) => call.url === "/api/community/admin/announcements")?.body).toEqual({
      title: "Street fair",
      body: "Saturday 10-4",
      priority: "normal",
      zip: "",
    });
  });

  it("moves between tabs with the arrow keys and hides a report with a reason", async () => {
    const user = userEvent.setup();
    const { container } = render(<AdminArea />);
    await signIn(user);
    const community = screen.getByRole("tab", { name: "Community" });
    community.focus();
    await user.keyboard("{ArrowRight}");
    const routes = screen.getByRole("tab", { name: "Routes" });
    expect(routes).toHaveAttribute("aria-selected", "true");
    expect(routes).toHaveFocus();

    expect(await screen.findByText("Buy cheap watches")).toBeVisible();
    expect(await axeViolations(container)).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Hide…" }));
    const form = screen.getByRole("form", { name: "Hide this report" });
    await user.type(within(form).getByLabelText("Why hide it? (kept on record)"), "Spam");
    await user.click(within(form).getByRole("button", { name: "Hide report" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Report hidden from the public");
    expect(calls.find((call) => call.url.endsWith("/hide"))?.body).toEqual({ reason: "Spam" });
  });

  it("says plainly when the Routes service is not running", async () => {
    routesUp = false;
    const user = userEvent.setup();
    render(<AdminArea />);
    await signIn(user);
    await user.click(screen.getByRole("tab", { name: "Routes" }));
    expect(
      await screen.findByRole("complementary", { name: "Reports unavailable" }),
    ).toHaveTextContent("Cannot reach the Routes service");
  });
});
