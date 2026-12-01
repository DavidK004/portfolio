"use client";

import { faBars, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "@/components/icon";
import { uiStrings } from "@/lib/content/shared";
import { wrapFocusTarget } from "@/lib/shell/focus-wrap";

const DRAWER_ID = "site-drawer";
// The sidebar takes over at lg (1024 px), so an open drawer closes there.
const DESKTOP_QUERY = "(width >= 64rem)";

// Without invoker command support (D-42), the buttons fall back to calling the dialog API themselves.
function supportsInvokerCommands(): boolean {
  return "command" in HTMLButtonElement.prototype;
}

const iconButtonClassName =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-fg transition-[background-color] duration-150 ease-standard hover:bg-field";

/** The top bar and the modal drawer below 1024 px (D-15, D-42). */
export function MobileNav({ header, nav }: { header: ReactNode; nav: ReactNode }) {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    const desktop = window.matchMedia(DESKTOP_QUERY);

    function handleToggle(event: Event): void {
      const isOpen = (event as ToggleEvent).newState === "open";
      setOpen(isOpen);
      if (isOpen) dialog?.querySelector<HTMLAnchorElement>("a[href]")?.focus();
    }
    function handleClose(): void {
      setOpen(false);
      const menuButton = menuButtonRef.current;
      // The menu button is shown below 1024 px. A media query, not checkVisibility(), which Safari < 17.4 lacks.
      if (menuButton && !desktop.matches) {
        menuButton.focus();
        return;
      }
      // Closed by crossing 1024 px: the menu button is hidden, so land on the sidebar's current (or first) link.
      const sidebar = document.getElementById("site-sidebar");
      (
        sidebar?.querySelector<HTMLElement>('[aria-current="page"]') ?? sidebar?.querySelector<HTMLElement>("a[href]")
      )?.focus();
    }
    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key !== "Tab" || !dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>("a[href], button")];
      const target = wrapFocusTarget(focusable, document.activeElement, event.shiftKey);
      if (!target) return;
      event.preventDefault();
      target.focus();
    }
    // The panel fills the dialog box (p-0), so a click whose target is the dialog itself hit the backdrop.
    function handleClick(event: MouseEvent): void {
      if (event.target === dialog) dialog?.close();
    }
    function handleViewportChange(event: MediaQueryListEvent): void {
      if (event.matches) dialog?.close();
    }

    dialog.addEventListener("toggle", handleToggle);
    dialog.addEventListener("close", handleClose);
    dialog.addEventListener("keydown", handleKeyDown);
    dialog.addEventListener("click", handleClick);
    desktop.addEventListener("change", handleViewportChange);
    // The invoker command can open the drawer before hydration, before the toggle listener exists.
    if (dialog.open) setOpen(true);
    return () => {
      dialog.removeEventListener("toggle", handleToggle);
      dialog.removeEventListener("close", handleClose);
      dialog.removeEventListener("keydown", handleKeyDown);
      dialog.removeEventListener("click", handleClick);
      desktop.removeEventListener("change", handleViewportChange);
    };
  }, []);

  return (
    <>
      <header className="sticky top-0 z-10 flex min-h-16 items-center gap-3 border-b border-line bg-surface px-4 lg:hidden">
        <div className="min-w-0 flex-1">{header}</div>
        <button
          ref={menuButtonRef}
          type="button"
          commandfor={DRAWER_ID}
          command="show-modal"
          aria-controls={DRAWER_ID}
          aria-expanded={open}
          onClick={() => {
            if (!supportsInvokerCommands()) dialogRef.current?.showModal();
          }}
          className={`-mr-2 ${iconButtonClassName}`}
        >
          <Icon icon={faBars} className="size-5" />
          <span className="sr-only">{uiStrings.shell.openMenu}</span>
        </button>
      </header>
      <dialog
        ref={dialogRef}
        id={DRAWER_ID}
        aria-label={uiStrings.shell.menuDialogLabel}
        closedby="any"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(320px,85vw)] max-w-none -translate-x-full overscroll-contain bg-surface p-0 text-muted transition-[translate,display,overlay] transition-discrete duration-250 ease-standard backdrop:bg-base/70 open:translate-x-0 motion-reduce:transition-none starting:open:-translate-x-full"
      >
        <div className="relative min-h-full px-4 py-6">
          <div className="pr-14">{header}</div>
          <div className="mt-10">{nav}</div>
          <button
            type="button"
            commandfor={DRAWER_ID}
            command="close"
            onClick={() => {
              if (!supportsInvokerCommands()) dialogRef.current?.close();
            }}
            className={`absolute top-2 right-2 ${iconButtonClassName}`}
          >
            <Icon icon={faXmark} className="size-5" />
            <span className="sr-only">{uiStrings.shell.closeMenu}</span>
          </button>
        </div>
      </dialog>
    </>
  );
}
