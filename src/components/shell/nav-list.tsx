"use client";

import { faAddressCard, faFolder, faHouse, faUser, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { Icon } from "@/components/icon";
import { uiStrings } from "@/lib/content/shared";
import { currentNavHref, NAV_ITEMS, type NavHref } from "@/lib/shell/navigation";

const NAV_ICONS: Record<NavHref, IconDefinition> = {
  "/": faHouse,
  "/projects": faFolder,
  "/about": faUser,
  "/contact": faAddressCard,
};

function closeSurroundingDialog(event: MouseEvent<HTMLAnchorElement>): void {
  event.currentTarget.closest("dialog")?.close();
}

export function NavList({ projectSlugs, variant }: { projectSlugs: readonly string[]; variant: "sidebar" | "drawer" }) {
  const currentHref = currentNavHref(usePathname(), projectSlugs);
  return (
    <nav aria-label={uiStrings.shell.mainNavLabel}>
      <ul className="flex flex-col">
        {NAV_ITEMS.map((item) => {
          const isCurrent = item.href === currentHref;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                // D-41: routes that don't exist yet must never be prefetched.
                prefetch={item.prefetch ? undefined : false}
                aria-current={isCurrent ? "page" : undefined}
                onClick={variant === "drawer" ? closeSurroundingDialog : undefined}
                data-nav-link
                className={`flex h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold text-fg transition-colors duration-150 ease-standard ${
                  isCurrent ? "bg-base" : "hover:bg-field"
                }`}
              >
                {/* D-22: the current item also gets a Primary icon, since base on surface alone isn't perceivable. */}
                <Icon icon={NAV_ICONS[item.href]} className={`size-5 shrink-0 ${isCurrent ? "text-primary" : ""}`} />
                <span data-nav-label>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
