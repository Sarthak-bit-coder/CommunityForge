import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "@/test/axe";
import { ForgotPasswordForm, ResetPasswordForm } from "./PasswordReset";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

function serve(path: string, status: number, body: unknown) {
  const fetch = vi.fn(async (url: string, init: RequestInit) =>
    url === `/api/community${path}` && init.method === "POST"
      ? Response.json(body, { status })
      : Response.json({ error: "No route" }, { status: 404 }),
  );
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

beforeEach(() => push.mockReset());
afterEach(() => vi.unstubAllGlobals());

describe("ForgotPasswordForm", () => {
  it("sends the email and shows the service's neutral answer", async () => {
    const message = "If that email has an account, a reset link is on its way.";
    const fetch = serve("/forgot", 200, { message });
    const { container } = render(<ForgotPasswordForm />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("Email"), "ana@example.com");
    await user.click(screen.getByRole("button", { name: "Send reset link" }));

    expect(await screen.findByRole("status")).toHaveTextContent(message);
    expect(JSON.parse(fetch.mock.calls[0]![1]!.body as string)).toEqual({
      email: "ana@example.com",
    });
    expect(await axeViolations(container)).toEqual([]);
  });
});

describe("ResetPasswordForm", () => {
  it("sends the token with the new password and goes to the account page", async () => {
    const fetch = serve("/reset", 200, { user: { email: "ana@example.com" } });
    const { container } = render(<ResetPasswordForm token="abc.def" />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("New password (at least 8 characters)"), "newpass12");
    await user.type(screen.getByLabelText("Confirm new password"), "newpass12");
    await user.click(screen.getByRole("button", { name: "Save password and sign in" }));

    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/account"));
    expect(JSON.parse(fetch.mock.calls[0]![1]!.body as string)).toEqual({
      password: "newpass12",
      confirm: "newpass12",
      token: "abc.def",
    });
    expect(await axeViolations(container)).toEqual([]);
  });

  it("shows why an expired link failed and stays on the page", async () => {
    serve("/reset", 400, { error: "That reset link has expired or was already used." });
    render(<ResetPasswordForm token="old" />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText("New password (at least 8 characters)"), "newpass12");
    await user.type(screen.getByLabelText("Confirm new password"), "newpass12");
    await user.click(screen.getByRole("button", { name: "Save password and sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("expired");
    expect(push).not.toHaveBeenCalled();
  });
});
