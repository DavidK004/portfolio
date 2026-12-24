// "Every page" for the shell criteria (shell.md → Testing scope). Each page spec adds its entry when it lands (D-41).

export type ShellPage = {
  path: string;
  title: string;
  currentNav: "Home" | "Projects" | "About me" | "Contact" | null;
  /** A 404 page: noindex and not in the sitemap (D-53). */
  notFound?: true;
};

export const SHELL_PAGES: ShellPage[] = [
  { path: "/", title: "David Katrinka · Junior Frontend Developer", currentNav: "Home" },
  { path: "/projects", title: "Projects · David Katrinka", currentNav: "Projects" },
  { path: "/projects/portfolio", title: "Portfolio · David Katrinka", currentNav: "Projects" },
  { path: "/about", title: "About me · David Katrinka", currentNav: "About me" },
  { path: "/contact", title: "Contact me · David Katrinka", currentNav: "Contact" },
  { path: "/this-page-does-not-exist", title: "Page not found · David Katrinka", currentNav: null, notFound: true },
  { path: "/projects/does-not-exist", title: "Page not found · David Katrinka", currentNav: null, notFound: true },
];

export const INDEXABLE_PAGES: ShellPage[] = SHELL_PAGES.filter((shellPage) => !shellPage.notFound);
export const NOT_FOUND_PAGES: ShellPage[] = SHELL_PAGES.filter((shellPage) => shellPage.notFound);
