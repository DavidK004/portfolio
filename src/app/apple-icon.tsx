import { ImageResponse } from "next/og";
import { MONOGRAM } from "@/lib/seo/monogram";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", backgroundColor: MONOGRAM.background }}>
      <svg width={size.width} height={size.height} viewBox={MONOGRAM.viewBox}>
        <g
          fill="none"
          stroke={MONOGRAM.foreground}
          strokeWidth={MONOGRAM.strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {MONOGRAM.paths.map((path) => (
            <path key={path} d={path} />
          ))}
        </g>
      </svg>
    </div>,
    size,
  );
}
