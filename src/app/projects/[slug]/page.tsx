import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageContent } from "@/components/page-content";
import { MORE_PROJECTS_LIMIT, ProjectDetail } from "@/components/project-detail/project-detail";
import {
  getOtherProjects,
  getProjectBody,
  getProjectBySlug,
  getProfile,
  getProjects,
  getSkillsByIds,
} from "@/lib/content";
import { pageMetadata } from "@/lib/seo/metadata";

// No `dynamicParams` under Cache Components. `src/proxy.ts` answers unknown slugs first (D-54); `notFound()` is the fallback.
// `ensureStatic = "navigation"` needs at least one entry here, which D-09's launch project guarantees.
export async function generateStaticParams() {
  return (await getProjects()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const [project, profile] = await Promise.all([getProjectBySlug(slug), getProfile()]);
  if (!project) notFound();
  return pageMetadata(
    { path: `/projects/${project.slug}`, title: project.title, description: project.summary, type: "article" },
    profile,
  );
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  // Look the slug up first: getProjectBody and getOtherProjects throw on an unknown slug (D-54).
  const project = await getProjectBySlug(slug);
  if (!project) notFound();
  const [Body, tagSkills, others] = await Promise.all([
    getProjectBody(slug),
    getSkillsByIds(project.tags),
    getOtherProjects(slug, MORE_PROJECTS_LIMIT),
  ]);
  // Grid cards show only the first tag (projects.md); one lookup, in the same order as the projects.
  const otherTags = await getSkillsByIds(others.map((other) => other.tags[0]));
  const moreProjects = others.map((other, index) => ({ project: other, tag: otherTags[index] }));
  return (
    <PageContent>
      <ProjectDetail project={project} tagSkills={tagSkills} body={<Body />} moreProjects={moreProjects} />
    </PageContent>
  );
}
