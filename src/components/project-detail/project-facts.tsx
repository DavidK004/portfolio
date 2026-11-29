import { Chip } from "@/components/chip";
import { ExternalLink } from "@/components/external-link";
import { formatLongDate, uiStrings, type Project, type Skill } from "@/lib/content";
import { isHttpsUrl } from "@/lib/urls";

const GROUP_HEADING_CLASS_NAME = "text-[1rem]/6 font-semibold text-fg";

/** The side card: skills, contributors and dates. */
export function ProjectFacts({ project, tagSkills }: { project: Project; tagSkills: Skill[] }) {
  const copy = uiStrings.projectDetail;
  return (
    <aside aria-label={copy.details} className="flex flex-col gap-6 self-start rounded-2xl bg-surface p-4">
      <div className="flex flex-col gap-2">
        <h3 className={GROUP_HEADING_CLASS_NAME}>{copy.skills}</h3>
        <ul className="flex flex-wrap gap-2">
          {tagSkills.map((skill) => (
            <Chip key={skill.id} icon={skill.icon}>
              {skill.name}
            </Chip>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className={GROUP_HEADING_CLASS_NAME}>{copy.contributors}</h3>
        <ul className="flex flex-col gap-1 text-[1rem]/6 text-muted">
          {project.contributors.map((contributor) => (
            <li key={contributor.name}>
              {contributor.url !== undefined && isHttpsUrl(contributor.url) ? (
                <ExternalLink
                  href={contributor.url}
                  className="inline-flex min-h-6 items-center text-muted underline underline-offset-2 hover:text-fg"
                >
                  {contributor.name}
                </ExternalLink>
              ) : (
                contributor.name
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-2">
        <h3 className={GROUP_HEADING_CLASS_NAME}>{copy.information}</h3>
        <div className="flex flex-col text-[1rem]/6 text-muted">
          <p>
            {copy.started} {formatLongDate(project.startedOn)}
          </p>
          {project.finishedOn !== undefined ? (
            <p>
              {copy.finished} {formatLongDate(project.finishedOn)}
            </p>
          ) : (
            <p>{copy.inProgress}</p>
          )}
        </div>
      </div>
    </aside>
  );
}
