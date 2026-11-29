"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export const REVEAL_THRESHOLD = 0.15;

// Fades and lifts its children in once, the first time 15% of them is visible.
// Hidden only while `html[data-js]` is set and motion is allowed (globals.css), so no-JS and reduced motion see everything.
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const [revealed, setRevealed] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    if (typeof IntersectionObserver === "undefined") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- no observer support: reveal on mount
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
          observer.disconnect();
        }
      },
      { threshold: REVEAL_THRESHOLD },
    );
    observer.observe(wrapper);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapperRef} data-reveal data-revealed={revealed ? "" : undefined} className={className}>
      {children}
    </div>
  );
}
