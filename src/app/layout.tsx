import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { getProfile } from "@/lib/content";
import "./globals.css";

// Every route must be fully prerendered (overview.md → Architecture rules).
export const ensureStatic = "navigation";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  return {
    title: `${profile.name} · ${profile.role}`,
    description: profile.tagline,
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
