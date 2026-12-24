import { faFolder, faUser } from "@fortawesome/free-solid-svg-icons";
import { ButtonLink } from "@/components/button-link";
import { DISPLAY_SIZE_CLASS_NAME } from "@/components/section-heading";
import { uiStrings } from "@/lib/content";
import { navPrefetch } from "@/lib/shell/navigation";
import { splitAccent } from "@/lib/text/split-accent";

export function HomeHero({ role, tagline }: { role: string; tagline: string }) {
  const { home } = uiStrings;
  const greeting = splitAccent(home.heroGreeting, home.heroGreetingAccent);
  const roleParts = splitAccent(role, home.heroRoleAccent);

  return (
    <section className="mx-auto flex w-full max-w-175 flex-col items-center gap-6">
      <h1 className={`text-center text-fg ${DISPLAY_SIZE_CLASS_NAME}`}>
        {greeting.before}
        <span className="text-primary">{greeting.accent}</span>
        {greeting.after} <br />
        {roleParts.before}
        <span className="text-primary">{roleParts.accent}</span>
        {roleParts.after}
      </h1>
      <p className="text-center text-[1rem]/6 font-semibold text-muted">{tagline}</p>
      <div className="flex w-full flex-col gap-4 sm:w-auto sm:flex-row sm:justify-center">
        <ButtonLink
          href="/about"
          variant="primary"
          prefetch={navPrefetch("/about")}
          icon={faUser}
          className="w-full sm:w-auto"
        >
          {home.aboutMe}
        </ButtonLink>
        <ButtonLink
          href="/projects"
          variant="secondary"
          prefetch={navPrefetch("/projects")}
          icon={faFolder}
          className="w-full sm:w-auto"
        >
          {home.viewProjects}
        </ButtonLink>
      </div>
    </section>
  );
}
