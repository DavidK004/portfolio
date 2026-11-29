import { notFound } from "next/navigation";
import { getProfile, getProjectBySlug, getProjects } from "@/lib/content";
import { OG_IMAGE_SIZE, renderOgImage } from "@/lib/og/og-image";

export const size = OG_IMAGE_SIZE;
export const contentType = "image/png";

export async function generateStaticParams() {
  return (await getProjects()).map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();
  const profile = await getProfile();
  return renderOgImage({
    title: project.title,
    subtitle: project.summary,
    byline: `${profile.name} · ${profile.role}`,
  });
}
