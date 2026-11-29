import { faFolder, faUser } from "@fortawesome/free-solid-svg-icons";
import { ButtonLink } from "@/components/button-link";
import { uiStrings } from "@/lib/content";
import { splitAccent } from "@/lib/text/split-accent";

export function HomeHero({ role, tagline }: { role: string; tagline: string }) {
  const { home } = uiStrings;
  const greeting = splitAccent(home.heroGreeting, home.heroGreetingAccent);
  const roleParts = splitAccent(role, home.heroRoleAccent);

  // D-41: /about and /projects aren't built yet, so their links must not prefetch. Remove `prefetch={false}` when each page lands.
  return (
    <section className="mx-auto flex w-full max-w-175 flex-col items-center gap-6">
      <h1 className="text-center text-[2.5rem]/[2.875rem] font-bold text-fg sm:text-[3rem]/[3.5rem] lg:text-[4rem]/[4.625rem]">
        {greeting.before}
        <span className="text-primary">{greeting.accent}</span>
        {greeting.after} <br />
        {roleParts.before}
        <span className="text-primary">{roleParts.accent}</span>
        {roleParts.after}
      </h1>
      <p className="text-center font-semibold text-base/6 text-muted">{tagline}</p>
      <div className="flex w-full flex-col gap-4 sm:w-auto sm:flex-row sm:justify-center">
        <ButtonLink href="/about" variant="primary" prefetch={false} icon={faUser} className="w-full sm:w-auto">
          {home.aboutMe}
        </ButtonLink>
        <ButtonLink href="/projects" variant="secondary" prefetch={false} icon={faFolder} className="w-full sm:w-auto">
          {home.viewProjects}
        </ButtonLink>
      </div>
    </section>
  );
}
