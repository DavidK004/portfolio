"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Reveals once the element's top edge is 15% into the viewport, whatever its height (D-43).
export const REVEAL_ROOT_MARGIN = "0px 0px -15% 0px";

// The trigger line as a share of the viewport height: a top edge above it on mount is never hidden (D-46).
export const REVEAL_TRIGGER_RATIO = 0.85;

// Fallback for a section whose top can't reach the trigger line: reveal once it's fully visible (D-46).
export const REVEAL_FALLBACK_THRESHOLD = 1;

type RevealState = "pending" | "hidden" | "revealed";

// Fades and lifts its children in once. The server render is "pending" (visible), so no-JS sees everything.
// On mount, a section already past the trigger line is revealed and never hidden. Otherwise it's hidden until
// its top edge is 15% into the viewport or it's fully visible, whichever comes first (D-43, D-46).
// Only "hidden" with motion allowed is styled invisible (globals.css), so reduced motion sees everything.
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const [state, setState] = useState<RevealState>("pending");
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    // No observer support, or already past the trigger line on mount: reveal now and never hide it (D-46).
    const revealNow =
      typeof IntersectionObserver === "undefined" ||
      wrapper.getBoundingClientRect().top < window.innerHeight * REVEAL_TRIGGER_RATIO;
    setState(revealNow ? "revealed" : "hidden");
    if (revealNow) return;

    const observers: IntersectionObserver[] = [];
    const disconnectAll = () => {
      for (const observer of observers) observer.disconnect();
    };
    const reveal = (entries: IntersectionObserverEntry[]) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setState("revealed");
      disconnectAll();
    };
    observers.push(
      new IntersectionObserver(reveal, { threshold: 0, rootMargin: REVEAL_ROOT_MARGIN }),
      new IntersectionObserver(reveal, { threshold: REVEAL_FALLBACK_THRESHOLD }),
    );
    for (const observer of observers) observer.observe(wrapper);
    return disconnectAll;
  }, []);

  return (
    <div ref={wrapperRef} data-reveal={state} className={className}>
      {children}
    </div>
  );
}
