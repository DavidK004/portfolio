"use client";

import { useState, type ReactNode } from "react";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/icon";

/** The row template: one column per field, 3 rows stacked below 768 px, the design's table columns from 768 px. */
export const EXPERIENCE_ROW_CLASS_NAME =
  "grid grid-cols-[2rem_minmax(0,1fr)_1.5rem] items-center gap-x-3 gap-y-1 px-6 md:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1.5fr)_1.5rem] md:gap-x-6";

/**
 * One experience disclosure (about.md, ABOUT-09): a full-row button over details that start collapsed. The details are
 * always in the DOM, so `aria-controls` resolves; without JS they stay visible and the chevron is hidden (D-50).
 */
export function ExperienceEntry({
  detailsId,
  summary,
  children,
}: {
  detailsId: string;
  summary: ReactNode;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <li>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={detailsId}
        onClick={() => setExpanded((previous) => !previous)}
        className={`${EXPERIENCE_ROW_CLASS_NAME} w-full py-4 text-left text-[1rem]/6 font-semibold text-muted transition-[background-color] duration-150 hover:bg-field focus-visible:-outline-offset-2`}
      >
        {summary}
        <Icon
          icon={faChevronDown}
          className={`col-start-3 row-start-1 hidden size-4 justify-self-end text-fg transition-transform duration-150 md:col-start-5 js:block ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>
      <div id={detailsId} className={`flex flex-col gap-4 px-6 pb-6 ${expanded ? "" : "js:hidden"}`}>
        {children}
      </div>
    </li>
  );
}
