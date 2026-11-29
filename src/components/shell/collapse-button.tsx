"use client";

import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { useSyncExternalStore } from "react";
import { Icon } from "@/components/icon";
import { uiStrings } from "@/lib/content/shared";
import { readSidebarCollapsed, subscribeSidebar, writeSidebarCollapsed } from "@/lib/shell/sidebar-state";

/** Toggles the 72 px rail. Hidden without JS, since the state lives on <html> and in localStorage. */
export function CollapseButton() {
  const collapsed = useSyncExternalStore(subscribeSidebar, readSidebarCollapsed, () => false);
  return (
    <button
      type="button"
      aria-controls="site-sidebar"
      aria-expanded={!collapsed}
      aria-label={collapsed ? uiStrings.shell.expandSidebar : uiStrings.shell.collapseSidebar}
      onClick={() => writeSidebarCollapsed(!collapsed)}
      className="hidden size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-base text-muted transition-[color] duration-150 ease-standard hover:text-fg js:grid"
    >
      <Icon
        icon={faArrowLeft}
        className="size-3.5 transition-transform duration-250 ease-standard motion-reduce:transition-none sidebar-collapsed:rotate-180"
      />
    </button>
  );
}
