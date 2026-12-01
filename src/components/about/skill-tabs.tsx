"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { tabIndexForKey } from "@/lib/about/tab-keys";

export type SkillTab = { id: string; label: string; panel: ReactNode };

const FADE_WIDTH = "2rem";

/** A mask that fades whichever edge of the tab bar has more tabs beyond it (the overflow cue below 640 px). */
function edgeFade(fadeStart: boolean, fadeEnd: boolean): string | undefined {
  if (!fadeStart && !fadeEnd) return undefined;
  const start = fadeStart ? `transparent, #000 ${FADE_WIDTH}` : "#000";
  const end = fadeEnd ? `#000 calc(100% - ${FADE_WIDTH}), transparent` : "#000";
  return `linear-gradient(to right, ${start}, ${end})`;
}

/**
 * WAI-ARIA tabs with automatic activation (about.md, ABOUT-05/06). The server renders this same tree; without JS the
 * `js:` rules leave the tablist hidden and every panel visible under its `h3` (D-50).
 */
export function SkillTabs({ tabs }: { tabs: SkillTab[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [overflow, setOverflow] = useState({ start: false, end: false });
  const scrollerRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const measureOverflow = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const start = scroller.scrollLeft > 1;
    const end = scroller.scrollWidth - scroller.scrollLeft - scroller.clientWidth > 1;
    setOverflow((previous) => (previous.start === start && previous.end === end ? previous : { start, end }));
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    measureOverflow();
    // Without ResizeObserver the cue is measured once and on scroll only.
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measureOverflow);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [measureOverflow]);

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>): void {
    const nextIndex = tabIndexForKey(event.key, selectedIndex, tabs.length);
    if (nextIndex === null) return;
    event.preventDefault();
    setSelectedIndex(nextIndex);
    // focus() alone doesn't reliably scroll an overflowing tab bar, so scroll explicitly; the bar's scroll padding
    // keeps the tab clear of the edge fades.
    const tab = tabRefs.current[nextIndex];
    tab?.focus({ preventScroll: true });
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  return (
    <div className="flex flex-col gap-7">
      <div className="hidden justify-center js:flex">
        <div
          ref={scrollerRef}
          onScroll={measureOverflow}
          style={{ maskImage: edgeFade(overflow.start, overflow.end) }}
          className="max-w-full scroll-px-8 overflow-x-auto rounded-full bg-surface"
        >
          <div role="tablist" aria-labelledby="skills-heading" className="flex w-max">
            {tabs.map((tab, index) => {
              const selected = index === selectedIndex;
              return (
                <button
                  key={tab.id}
                  ref={(element) => {
                    tabRefs.current[index] = element;
                  }}
                  type="button"
                  role="tab"
                  id={`skills-tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={`skills-panel-${tab.id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setSelectedIndex(index)}
                  onKeyDown={handleKeyDown}
                  className={`min-h-11 border-b-2 px-5 text-[1rem]/6 font-semibold whitespace-nowrap text-fg transition-[background-color] duration-150 hover:bg-field focus-visible:-outline-offset-2 lg:min-h-10 ${
                    selected ? "border-tab-indicator" : "border-transparent"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      {tabs.map((tab, index) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`skills-panel-${tab.id}`}
          aria-labelledby={`skills-tab-${tab.id}`}
          // WAI-ARIA tabs: a panel with no focusable content is itself focusable, so Tab reaches it from the tablist.
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className={`flex flex-col gap-6 rounded-[1.25rem] ${index === selectedIndex ? "" : "js:hidden"}`}
        >
          <h3 className="text-center text-xl/7 font-bold text-fg js:sr-only">{tab.label}</h3>
          {tab.panel}
        </div>
      ))}
    </div>
  );
}
