import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { Reveal, REVEAL_ROOT_MARGIN } from "./reveal";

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

beforeEach(() => {
  observers.length = 0;
  vi.stubGlobal("IntersectionObserver", FakeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("SHELL-15: Reveal starts unrevealed and observes once its top is 15% into the viewport", () => {
  const { container } = render(<Reveal>content</Reveal>);
  const wrapper = container.querySelector("[data-reveal]");

  expect(wrapper).toHaveTextContent("content");
  expect(wrapper).not.toHaveAttribute("data-revealed");
  expect(REVEAL_ROOT_MARGIN).toBe("0px 0px -15% 0px");
  expect(observers[0].options?.threshold).toBe(0);
  expect(observers[0].options?.rootMargin).toBe("0px 0px -15% 0px");
  expect(observers[0].observe).toHaveBeenCalledWith(wrapper);
});

test("SHELL-15: Reveal disconnects its observer on unmount", () => {
  const { unmount } = render(<Reveal>content</Reveal>);

  unmount();
  expect(observers[0].disconnect).toHaveBeenCalled();
});

test("SHELL-15: Reveal reveals once on intersection", () => {
  const { container } = render(<Reveal>content</Reveal>);
  const wrapper = container.querySelector("[data-reveal]");

  act(() => observers[0].callback([{ isIntersecting: true }]));
  expect(wrapper).toHaveAttribute("data-revealed");
  expect(observers[0].disconnect).toHaveBeenCalled();

  act(() => observers[0].callback([{ isIntersecting: false }]));
  expect(wrapper).toHaveAttribute("data-revealed");
});

test("SHELL-15: Reveal without IntersectionObserver is revealed immediately", () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  const { container } = render(<Reveal>content</Reveal>);

  expect(container.querySelector("[data-reveal]")).toHaveAttribute("data-revealed");
});
