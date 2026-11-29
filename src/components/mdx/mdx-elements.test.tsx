import type { ComponentProps, ComponentType } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MDX_ELEMENTS, MdxLink } from "./mdx-elements";

describe("MDX elements", () => {
  it("SHELL-13: an https link in MDX opens in a new tab and says so", () => {
    render(<MdxLink href="https://example.com">Docs</MdxLink>);
    const link = screen.getByRole("link", { name: /^Docs\s?\(opens in new tab\)$/ });
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link.getAttribute("rel")).toContain("noreferrer");
  });

  it.each(["/projects", "#goal", "mailto:a@b.example"])(
    "SHELL-13: internal, hash and mailto links in MDX stay in the tab (%s)",
    (href) => {
      render(<MdxLink href={href}>Text</MdxLink>);
      const link = screen.getByRole("link", { name: "Text" });
      expect(link.hasAttribute("target")).toBe(false);
    },
  );

  it("DETAIL-05: a code block is a keyboard-scrollable region", () => {
    const Pre = MDX_ELEMENTS.pre as ComponentType<ComponentProps<"pre">>;
    const { container } = render(
      <Pre>
        <code>const value = 1;</code>
      </Pre>,
    );
    expect(container.querySelector("pre")?.getAttribute("tabindex")).toBe("0");
  });
});
