import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import { makeProfile } from "../../../tests/fixtures/content";
import { StatusLine } from "./status-line";

test("SHELL-19: status text without a dot when not available", () => {
  const { status } = makeProfile({ status: { text: "Currently at HTEC", availableForWork: false } });
  const { container } = render(<StatusLine status={status} />);

  expect(screen.getByText("Currently at HTEC")).toBeInTheDocument();
  expect(container.querySelector("[data-status-dot]")).toBeNull();
});

test("SHELL-19: dot when available for work", () => {
  const { status } = makeProfile({ status: { text: "Open for work", availableForWork: true } });
  const { container } = render(<StatusLine status={status} />);

  expect(screen.getByText("Open for work")).toBeInTheDocument();
  expect(container.querySelector("[data-status-dot]")).toHaveAttribute("aria-hidden", "true");
});
