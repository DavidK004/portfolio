import type { Profile } from "@/lib/content/shared";

/** The status under the name. The dot only shows when available for work, and is decorative (D-35). */
export function StatusLine({ status }: { status: Profile["status"] }) {
  return (
    <p className="flex items-center gap-1.5 text-sm text-muted">
      {status.availableForWork && (
        <span
          data-status-dot
          aria-hidden="true"
          className="size-2 shrink-0 rounded-full bg-status lg:sidebar-collapsed:absolute lg:sidebar-collapsed:top-8 lg:sidebar-collapsed:left-8 lg:sidebar-collapsed:ring-2 lg:sidebar-collapsed:ring-surface"
        />
      )}
      <span className="lg:sidebar-collapsed:sr-only">{status.text}</span>
    </p>
  );
}
