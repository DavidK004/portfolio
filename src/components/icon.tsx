import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";

/** A Font Awesome icon as inline SVG. Always decorative: the surrounding element carries the name. */
export function Icon({ icon, className }: { icon: IconDefinition; className?: string }) {
  const [width, height, , , pathData] = icon.icon;
  const paths = Array.isArray(pathData) ? pathData : [pathData];
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {paths.map((path, index) => (
        // Static path list (duotone icons can repeat an empty string), so the index is the stable key.
        <path key={index} d={path} />
      ))}
    </svg>
  );
}
