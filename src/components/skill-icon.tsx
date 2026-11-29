import { faCode } from "@fortawesome/free-solid-svg-icons";
import { Icon } from "@/components/icon";
import { simpleIconPath } from "@/lib/content";

/** A skill's icon: a local svg, a Simple Icons logo by slug, or the generic code icon. Always decorative. */
export function SkillIcon({ icon, className }: { icon?: string; className?: string }) {
  if (icon?.startsWith("/")) {
    // A local SVG gains nothing from the image optimizer.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={icon} alt="" className={className} />;
  }
  const path = icon ? simpleIconPath(icon) : null;
  if (path === null) return <Icon icon={faCode} className={className} />;
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false" className={className}>
      <path d={path} />
    </svg>
  );
}
