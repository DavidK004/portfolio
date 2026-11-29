import { act, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Reveal } from "./reveal";

type Callback = (entries: Array<{ isIntersecting: boolean }>) => void;

const observers: FakeObserver[] = [];

class FakeObserver {
  callback: Callback;
  options: IntersectionObserverInit | undefined;
  disconnect = vi.fn();
  observe = vi.fn();
  unobserve = vi.fn();

  constructor(callback: Callback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.options = options;
    observers.push(this);
  }
}

// The viewport is 1000 px tall, so a top of 1000 px or more is entirely below the fold.
function setTop(top: number) {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ top } as DOMRect);
}

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  vi.stubGlobal("innerHeight", 1000);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderReveal() {
  const view = render(<Reveal>content</Reveal>);
  return { ...view, wrapper: view.container.querySelector("[data-reveal]") };
}

test("SHELL-15: Reveal renders pending on the server render", () => {
  expect(renderToString(<Reveal>x</Reveal>)).toContain('data-reveal="pending"');
});

test("SHELL-22: a section on screen at mount is revealed and never observed", () => {
  setTop(999);
  const { wrapper } = renderReveal();

  expect(wrapper).toHaveTextContent("content");
  expect(wrapper).toHaveAttribute("data-reveal", "revealed");
  expect(observers.length).toBe(0);
});

test("SHELL-22: a section above the viewport on mount is revealed", () => {
  setTop(-500);
  const { wrapper } = renderReveal();

  expect(wrapper).toHaveAttribute("data-reveal", "revealed");
});

test("SHELL-15: a section below the viewport is hidden and observed twice", () => {
  setTop(1000);
  const { wrapper } = renderReveal();

  expect(wrapper).toHaveAttribute("data-reveal", "hidden");
  expect(observers.length).toBe(2);
  expect(observers[0].options).toEqual({ threshold: 0, rootMargin: "0px 0px -15% 0px" });
  expect(observers[1].options).toEqual({ threshold: 1 });
  expect(observers[0].observe).toHaveBeenCalledWith(wrapper);
  expect(observers[1].observe).toHaveBeenCalledWith(wrapper);
});

test("SHELL-15: the trigger observer reveals once and disconnects both", () => {
  setTop(1000);
  const { wrapper } = renderReveal();

  act(() => observers[0].callback([{ isIntersecting: true }]));
  expect(wrapper).toHaveAttribute("data-reveal", "revealed");
  expect(observers[0].disconnect).toHaveBeenCalled();
  expect(observers[1].disconnect).toHaveBeenCalled();

  act(() => observers[0].callback([{ isIntersecting: false }]));
  expect(wrapper).toHaveAttribute("data-reveal", "revealed");
});

test("SHELL-22: the fully-visible fallback reveals", () => {
  setTop(1000);
  const { wrapper } = renderReveal();

  act(() => observers[1].callback([{ isIntersecting: true }]));
  expect(wrapper).toHaveAttribute("data-reveal", "revealed");
  expect(observers[0].disconnect).toHaveBeenCalled();
  expect(observers[1].disconnect).toHaveBeenCalled();

  act(() => observers[1].callback([{ isIntersecting: false }]));
  expect(wrapper).toHaveAttribute("data-reveal", "revealed");
});

test("SHELL-15: unmount disconnects both observers", () => {
  setTop(1000);
  const { unmount } = renderReveal();

  unmount();
  expect(observers[0].disconnect).toHaveBeenCalled();
  expect(observers[1].disconnect).toHaveBeenCalled();
});

test("SHELL-15: without IntersectionObserver the section is revealed", () => {
  setTop(1000);
  vi.stubGlobal("IntersectionObserver", undefined);
  const { wrapper } = renderReveal();

  expect(wrapper).toHaveAttribute("data-reveal", "revealed");
});
