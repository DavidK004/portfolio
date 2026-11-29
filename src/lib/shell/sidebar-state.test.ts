// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  SIDEBAR_STORAGE_KEY,
  readSidebarCollapsed,
  sidebarInitScript,
  subscribeSidebar,
  writeSidebarCollapsed,
} from "./sidebar-state";

function runInitScript(): void {
  new Function(sidebarInitScript)();
}

beforeEach(() => {
  for (const name of Array.from(document.documentElement.getAttributeNames())) {
    document.documentElement.removeAttribute(name);
  }
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("sidebarInitScript", () => {
  it('SHELL-06: a saved "true" collapses before paint', () => {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, "true");
    runInitScript();
    expect(document.documentElement.dataset.sidebar).toBe("collapsed");
    expect(document.documentElement.hasAttribute("data-js")).toBe(true);
  });

  it.each([["false"], [null], ["yes"]])("SHELL-06: other saved values leave it expanded (%s)", (saved) => {
    if (saved !== null) localStorage.setItem(SIDEBAR_STORAGE_KEY, saved);
    runInitScript();
    expect(document.documentElement.hasAttribute("data-sidebar")).toBe(false);
    expect(document.documentElement.hasAttribute("data-js")).toBe(true);
  });

  it("Review Focus: blocked storage doesn't throw", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    expect(() => runInitScript()).not.toThrow();
    expect(document.documentElement.hasAttribute("data-js")).toBe(true);
    expect(document.documentElement.hasAttribute("data-sidebar")).toBe(false);
  });
});

describe("writeSidebarCollapsed / readSidebarCollapsed", () => {
  it("SHELL-06: collapsing sets the attribute and stores true", () => {
    writeSidebarCollapsed(true);
    expect(document.documentElement.dataset.sidebar).toBe("collapsed");
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("true");
    expect(readSidebarCollapsed()).toBe(true);
  });

  it("SHELL-06: expanding removes the attribute and stores false", () => {
    writeSidebarCollapsed(true);
    writeSidebarCollapsed(false);
    expect(document.documentElement.hasAttribute("data-sidebar")).toBe(false);
    expect(localStorage.getItem(SIDEBAR_STORAGE_KEY)).toBe("false");
    expect(readSidebarCollapsed()).toBe(false);
  });

  it("Review Focus: blocked setItem still changes the attribute", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "QuotaExceededError");
    });
    expect(() => writeSidebarCollapsed(true)).not.toThrow();
    expect(document.documentElement.dataset.sidebar).toBe("collapsed");
  });
});

describe("subscribeSidebar", () => {
  it("SHELL-06: notifies on change and stops after unsubscribing", async () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeSidebar(onChange);
    writeSidebarCollapsed(true);
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledTimes(1);

    unsubscribe();
    writeSidebarCollapsed(false);
    await Promise.resolve();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
