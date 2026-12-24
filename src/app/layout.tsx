import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SiteFooter } from "@/components/shell/site-footer";
import { MobileNav } from "@/components/shell/mobile-nav";
import { NavList } from "@/components/shell/nav-list";
import { ProfileHeader } from "@/components/shell/profile-header";
import { SkipLink } from "@/components/shell/skip-link";
import { Sidebar } from "@/components/shell/sidebar";
import { umamiScriptAttributes } from "@/lib/analytics/config";
import { buildVersion } from "@/lib/build-version";
import { getProfile, getProjects } from "@/lib/content";
import { robotsMetadata, siteUrl } from "@/lib/indexing";
import { sidebarInitScript } from "@/lib/shell/sidebar-state";
import { rootTitle } from "@/lib/shell/titles";
import "./globals.css";

// Every route must be fully prerendered (overview.md → Architecture rules).
export const ensureStatic = "navigation";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  return {
    metadataBase: new URL(siteUrl({ SITE_URL: process.env.SITE_URL })),
    title: rootTitle(profile),
    description: profile.tagline,
    robots: robotsMetadata({ ALLOW_INDEXING: process.env.ALLOW_INDEXING }),
    other: { version: buildVersion({ SOURCE_COMMIT: process.env.SOURCE_COMMIT }) },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [profile, projects] = await Promise.all([getProfile(), getProjects()]);
  const projectSlugs = projects.map(({ slug }) => slug);
  const umamiAttributes = umamiScriptAttributes({ UMAMI_WEBSITE_ID: process.env.UMAMI_WEBSITE_ID });
  return (
    // The <head> script sets data-js and data-sidebar on <html> before paint, so React must accept the DOM's attributes.
    <html lang="en" className={`${inter.variable} antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: sidebarInitScript }} />
        {umamiAttributes ? <script defer {...umamiAttributes} /> : null}
      </head>
      <body className="min-h-dvh lg:grid lg:grid-cols-[auto_minmax(0,1fr)]">
        <SkipLink />
        <Sidebar profile={profile} projectSlugs={projectSlugs} />
        <div className="flex min-h-dvh min-w-0 flex-col">
          <MobileNav
            header={<ProfileHeader profile={profile} />}
            nav={<NavList projectSlugs={projectSlugs} variant="drawer" />}
          />
          <main id="main-content" tabIndex={-1} className="flex-1">
            {children}
          </main>
          <SiteFooter profile={profile} />
        </div>
      </body>
    </html>
  );
}
