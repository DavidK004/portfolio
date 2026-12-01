// "Every page" for the shell criteria (shell.md → Testing scope). Each page spec adds its entry when it lands (D-41).

export type ShellPage = {
  path: string;
  title: string;
  currentNav: "Home" | "Projects" | "About me" | "Contact" | null;
};

export const SHELL_PAGES: ShellPage[] = [
  { path: "/", title: "David Katrinka · Junior Frontend Developer", currentNav: "Home" },
  { path: "/projects", title: "Projects · David Katrinka", currentNav: "Projects" },
  { path: "/projects/portfolio", title: "Portfolio · David Katrinka", currentNav: "Projects" },
  { path: "/about", title: "About me · David Katrinka", currentNav: "About me" },
  { path: "/contact", title: "Contact me · David Katrinka", currentNav: "Contact" },
];
