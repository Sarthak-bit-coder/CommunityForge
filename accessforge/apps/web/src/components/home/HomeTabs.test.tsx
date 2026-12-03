import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { axeViolations } from "@/test/axe";
import { HomeTabs } from "./HomeTabs";

const PANELS = {
  community: <p>Community pages</p>,
  routes: <p>Routes pages</p>,
};

it("shows Community first and switches to Routes by click and by arrow key", async () => {
  const user = userEvent.setup();
  const { container } = render(<HomeTabs panels={PANELS} />);
  const community = screen.getByRole("tab", { name: "Community" });
  const routes = screen.getByRole("tab", { name: "Routes" });

  expect(community).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("tabpanel")).toHaveTextContent("Community pages");
  expect(await axeViolations(container)).toEqual([]);

  await user.click(routes);
  expect(routes).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("tabpanel")).toHaveTextContent("Routes pages");
  expect(screen.queryByText("Community pages")).toBeNull();

  routes.focus();
  await user.keyboard("{ArrowLeft}");
  expect(community).toHaveFocus();
  await user.keyboard("{End}");
  expect(routes).toHaveFocus();
  expect(screen.getByRole("tabpanel")).toHaveTextContent("Routes pages");
});
