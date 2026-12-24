import Image from "next/image";
import { faGithub, faLinkedin, faTelegram } from "@fortawesome/free-brands-svg-icons";
import { faAt, faFile, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
import { buttonClassName } from "@/components/button-link";
import { ExternalLink } from "@/components/external-link";
import { Icon } from "@/components/icon";
import { HEADING_SIZE_CLASS_NAME } from "@/components/section-heading";
import { umamiEventAttributes, type SocialNetwork } from "@/lib/analytics/events";
import { uiStrings, type Profile } from "@/lib/content";
import { isHttpsUrl } from "@/lib/urls";

const SOCIAL_LINK_CLASS_NAME =
  "flex min-h-11 min-w-16 flex-col items-center gap-1 text-[0.875rem]/5 text-muted transition-[color] duration-150 hover:text-fg";

function SocialLabel({ icon, label }: { icon: IconDefinition; label: string }) {
  return (
    <>
      <Icon icon={icon} className="size-6" />
      {label}
    </>
  );
}

/**
 * About intro: h1, lead, View CV, portrait and the "Contact me" row. The DOM order is photo, text, contact, so the photo
 * sits above the text on phones and the focus order (View CV, then the social links) matches the layout at every width.
 */
export function AboutIntro({ profile }: { profile: Profile }) {
  const { about, footer } = uiStrings;
  const socials = [
    { label: footer.socials.github, href: profile.socials.github, icon: faGithub, network: "github" as SocialNetwork },
    {
      label: footer.socials.linkedin,
      href: profile.socials.linkedin,
      icon: faLinkedin,
      network: "linkedin" as SocialNetwork,
    },
    {
      label: footer.socials.telegram,
      href: profile.socials.telegram,
      icon: faTelegram,
      network: "telegram" as SocialNetwork,
    },
  ].flatMap((social) => (isHttpsUrl(social.href) ? [{ ...social, href: social.href }] : []));

  return (
    <div className="flex flex-col items-center gap-8 md:grid md:grid-cols-[minmax(0,26rem)_auto] md:items-start md:justify-between md:gap-x-8 md:gap-y-4">
      <Image
        src={profile.photo.src}
        alt={profile.photo.alt}
        width={150}
        height={225}
        loading="eager"
        className="h-[14.0625rem] w-[9.375rem] rounded-3xl object-cover md:col-start-2 md:row-start-1 md:justify-self-center"
      />
      <div className="flex w-full flex-col items-center gap-6 text-center md:col-start-1 md:row-span-2 md:row-start-1 md:items-start md:pt-8 md:text-left">
        <div className="flex flex-col gap-4">
          <h1 className={HEADING_SIZE_CLASS_NAME}>{about.title}</h1>
          <p className="text-[1.125rem]/[1.625rem] font-semibold text-muted sm:text-xl/6">{profile.about}</p>
        </div>
        <a
          href={profile.cvPath}
          target="_blank"
          rel="noopener noreferrer"
          {...umamiEventAttributes("cv-open")}
          className={buttonClassName("primary", "w-full sm:w-auto")}
        >
          <Icon icon={faFile} className="size-4 shrink-0" />
          {about.viewCv}
          <span className="sr-only"> {about.cvLinkHint}</span>
        </a>
      </div>
      <section
        aria-labelledby="contact-me-heading"
        className="flex flex-col items-center gap-3 md:col-start-2 md:row-start-2"
      >
        <h2 id="contact-me-heading" className="text-[0.875rem]/5 font-medium text-fg">
          {about.contactMe}
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:flex">
          {socials.map(({ label, href, icon, network }) => (
            <li key={label}>
              <ExternalLink
                href={href}
                className={SOCIAL_LINK_CLASS_NAME}
                analytics={umamiEventAttributes("social-click", { network })}
              >
                <SocialLabel icon={icon} label={label} />
              </ExternalLink>
            </li>
          ))}
          <li>
            <a
              href={`mailto:${profile.email}`}
              className={SOCIAL_LINK_CLASS_NAME}
              {...umamiEventAttributes("social-click", { network: "email" })}
            >
              <SocialLabel icon={faAt} label={footer.socials.email} />
            </a>
          </li>
        </ul>
      </section>
    </div>
  );
}
