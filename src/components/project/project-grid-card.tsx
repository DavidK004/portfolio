import Image from "next/image";
import Link from "next/link";
import { CHIP_CLASS_NAME } from "@/components/chip";
import { SkillIcon } from "@/components/skill-icon";
import type { Project, Skill } from "@/lib/content";

/** One grid card: a project and the skill of its first tag. */
export type ProjectGridItem = { project: Project; tag: Skill };

/**
 * Rendered card widths: 348 px once the 796 px grid fits (from 844 without the sidebar; with the expanded sidebar from
 * 1164, so 1024–1163 overshoots by ≤ 70 px), two columns of 50vw − 74px from 768, one column inside the page padding below.
 */
export const PROJECT_GRID_SIZES =
  "(min-width: 844px) 348px, (min-width: 768px) calc(50vw - 74px), (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)";

/**
 * Project card (grid): the whole card is one link, the title link stretched over it. The chip sits outside the link,
 * so it isn't part of the link's name and isn't focusable. The link keeps its own focus ring; the card mirrors hover.
 */
export function ProjectGridCard({ project, tag }: ProjectGridItem) {
  return (
    <article className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[translate,border-color] duration-150 hover:border-line-strong has-[a:focus-visible]:border-line-strong motion-safe:hover:-translate-y-0.5 motion-safe:has-[a:focus-visible]:-translate-y-0.5">
      <div className="relative aspect-[16/10] w-full">
        <Image
          src={project.cover.src}
          alt={project.cover.alt}
          fill
          sizes={PROJECT_GRID_SIZES}
          className="object-cover"
        />
      </div>
      <div className="flex flex-1 items-end justify-between gap-4 p-4">
        <div className="flex min-w-0 flex-col">
          <h3 className="text-[1rem]/6 font-semibold text-fg">
            {/* prefetch off: /projects/[slug] doesn't exist yet (D-41); project-detail.md turns it on. */}
            <Link href={`/projects/${project.slug}`} prefetch={false} className="after:absolute after:inset-0">
              {project.title}
            </Link>
          </h3>
          <p className="text-[1rem]/6 font-semibold text-muted">{project.summary}</p>
        </div>
        <span className={`${CHIP_CLASS_NAME} shrink-0`}>
          <SkillIcon icon={tag.icon} className="size-3 shrink-0" />
          {tag.name}
        </span>
      </div>
    </article>
  );
}
