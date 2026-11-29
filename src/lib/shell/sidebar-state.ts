export const SIDEBAR_STORAGE_KEY = "sidebar-collapsed";

/**
 * Runs in <head> before first paint. ES5 only, self-contained.
 * Marks JS as available and restores the saved collapsed state.
 */
export const sidebarInitScript = `(function () {
  var root = document.documentElement;
  root.setAttribute("data-js", "");
  try {
    if (localStorage.getItem(${JSON.stringify(SIDEBAR_STORAGE_KEY)}) === "true") {
      root.setAttribute("data-sidebar", "collapsed");
    }
  } catch (error) {}
})();`;

export function readSidebarCollapsed(): boolean {
  return document.documentElement.dataset.sidebar === "collapsed";
}

export function writeSidebarCollapsed(collapsed: boolean): void {
  const root = document.documentElement;
  if (collapsed) {
    root.dataset.sidebar = "collapsed";
  } else {
    delete root.dataset.sidebar;
  }
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
  } catch {
    // Storage blocked: the in-page state still applies for this visit.
  }
}

export function subscribeSidebar(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-sidebar"],
  });
  return () => observer.disconnect();
}
