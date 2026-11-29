import { ExternalLink } from "@/components/external-link";
import { isHttpsUrl } from "@/lib/urls";
import { uiStrings } from "@/lib/content";
import type { Profile } from "@/lib/content/shared";

const linkClassName = "inline-flex min-h-6 items-center text-muted hover:underline focus-visible:underline";

export function SiteFooter({ profile }: { profile: Profile }) {
  const { footer } = uiStrings;
  const socials = [
    { label: footer.socials.github, href: profile.socials.github },
    { label: footer.socials.linkedin, href: profile.socials.linkedin },
    { label: footer.socials.telegram, href: profile.socials.telegram },
  ].flatMap(({ label, href }) => (isHttpsUrl(href) ? [{ label, href }] : []));

  return (
    <footer className="mx-4 mt-10 mb-6 grid gap-10 rounded-2xl border border-line bg-surface px-6 py-10 text-center md:grid-cols-3 lg:mx-8.5">
      <div>
        <p className="font-semibold text-fg">{profile.name}</p>
        <p className="mt-1 text-sm text-muted">{profile.role}</p>
      </div>
      <div>
        <p className="font-semibold text-fg">{footer.findMeOn}</p>
        <ul className="mt-2 flex flex-col items-center gap-1 text-sm">
          {socials.map(({ label, href }) => (
            <li key={label}>
              <ExternalLink href={href} className={linkClassName}>
                {label}
              </ExternalLink>
            </li>
          ))}
          <li>
            <a href={`mailto:${profile.email}`} className={linkClassName}>
              {footer.socials.email}
            </a>
          </li>
        </ul>
      </div>
      <div>
        <p className="font-semibold text-fg">{footer.builtUsing}</p>
        <p className="mt-2 text-sm text-muted">{footer.stack}</p>
      </div>
    </footer>
  );
}
