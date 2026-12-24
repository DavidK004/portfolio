import { faCode, faEye } from "@fortawesome/free-solid-svg-icons";
import { ExternalButtonLink } from "@/components/button-link";
import { HEADING_SIZE_CLASS_NAME } from "@/components/section-heading";
import { umamiEventAttributes } from "@/lib/analytics/events";
import { uiStrings, type Project } from "@/lib/content";
import { isHttpsUrl } from "@/lib/urls";

/** Title, summary and the external action buttons; the buttons block is omitted when the project has no links. */
export function ProjectHeader({ project }: { project: Project }) {
  const { live, repo } = project.links;
  const liveUrl = live !== undefined && isHttpsUrl(live) ? live : null;
  const repoUrl = repo !== undefined && isHttpsUrl(repo) ? repo : null;
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className={`${HEADING_SIZE_CLASS_NAME} break-words`}>{project.title}</h1>
        <p className="text-[1rem]/6 font-semibold break-words text-muted">{project.summary}</p>
      </div>
      {liveUrl !== null || repoUrl !== null ? (
        <div className="flex flex-col gap-3 sm:flex-row md:shrink-0">
          {liveUrl !== null ? (
            <ExternalButtonLink
              href={liveUrl}
              variant="primary"
              icon={faEye}
              className="w-full sm:w-auto"
              analytics={umamiEventAttributes("project-live", { slug: project.slug })}
            >
              {uiStrings.projects.viewProject}
            </ExternalButtonLink>
          ) : null}
          {repoUrl !== null ? (
            <ExternalButtonLink
              href={repoUrl}
              variant="secondary"
              icon={faCode}
              className="w-full sm:w-auto"
              analytics={umamiEventAttributes("project-code", { slug: project.slug })}
            >
              {uiStrings.projectDetail.viewCode}
            </ExternalButtonLink>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
