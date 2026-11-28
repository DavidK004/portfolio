import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Every route must be fully prerendered (overview.md → Architecture rules).
export const ensureStatic = "navigation";

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

// Temporary copy for the step-0 placeholder page; replaced via src/lib/content (content plan) and seo-analytics.md.
export const metadata: Metadata = {
  title: "David Katrinka · Junior Frontend Developer",
  description: "React & TypeScript apps for industrial automation and HR tech.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
