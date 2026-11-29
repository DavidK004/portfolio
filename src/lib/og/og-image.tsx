import { ImageResponse } from "next/og";

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };

// Satori can't read CSS variables, so the design-system tokens are repeated here as hex:
// base (background), fg (title), muted (subtitle), primary (byline).
const OG_COLORS = { background: "#171725", title: "#ffffff", subtitle: "#858b98", byline: "#55f284" };

type OgImageContent = { title: string; subtitle: string; byline: string };

/** A text-only card in the site's colours, drawn with the bundled default font (no file, no network). */
export function renderOgImage({ title, subtitle, byline }: OgImageContent): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 80,
        backgroundColor: OG_COLORS.background,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 64, fontWeight: 700, color: OG_COLORS.title, lineHeight: 1.15 }}>{title}</div>
        <div style={{ fontSize: 32, color: OG_COLORS.subtitle, lineHeight: 1.35 }}>{subtitle}</div>
      </div>
      <div style={{ fontSize: 28, color: OG_COLORS.byline }}>{byline}</div>
    </div>,
    OG_IMAGE_SIZE,
  );
}
