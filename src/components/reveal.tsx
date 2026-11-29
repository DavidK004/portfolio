"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// Reveals once the element's top edge is 15% into the viewport, whatever its height (D-43).
export const REVEAL_ROOT_MARGIN = "0px 0px -15% 0px";

// Fades and lifts its children in once, the first time their top edge is 15% into the viewport.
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
      { threshold: 0, rootMargin: REVEAL_ROOT_MARGIN },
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
