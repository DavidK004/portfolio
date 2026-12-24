import { faFolder, faHouse } from "@fortawesome/free-solid-svg-icons";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/button-link";
import { PageContent } from "@/components/page-content";
import { PageHeader } from "@/components/page-header";
import { DISPLAY_SIZE_CLASS_NAME } from "@/components/section-heading";
import { uiStrings } from "@/lib/content";
import { navPrefetch } from "@/lib/shell/navigation";

// `robots: null` keeps Next's own `noindex` as the only robots tag on a 404 (D-53).
export const metadata: Metadata = { title: uiStrings.notFound.title, robots: null };

export default function NotFound() {
  const { notFound } = uiStrings;
  return (
    <PageContent>
      <div className="flex flex-col items-center gap-6">
        <p aria-hidden="true" className={`text-center text-primary ${DISPLAY_SIZE_CLASS_NAME}`}>
          {notFound.code}
        </p>
        <PageHeader title={notFound.title} subtitle={notFound.subtitle} />
        <div className="flex w-full flex-col gap-4 sm:w-auto sm:flex-row sm:justify-center">
          <ButtonLink
            href="/"
            variant="primary"
            prefetch={navPrefetch("/")}
            icon={faHouse}
            className="w-full sm:w-auto"
          >
            {notFound.backHome}
          </ButtonLink>
          <ButtonLink
            href="/projects"
            variant="secondary"
            prefetch={navPrefetch("/projects")}
            icon={faFolder}
            className="w-full sm:w-auto"
          >
            {notFound.viewProjects}
          </ButtonLink>
        </div>
      </div>
    </PageContent>
  );
}
