import Image from "next/image";
import { uiStrings, type ContentImage } from "@/lib/content";

/** Two columns from 768 (no sidebar), from 1024 beside the 304 px sidebar (+ 64 px padding, 40 px gap); 430 px at 1280. */
export const GALLERY_SIZES =
  "(min-width: 1280px) 430px, (min-width: 1024px) calc(50vw - 204px), (min-width: 768px) calc(50vw - 44px), (min-width: 640px) calc(100vw - 3rem), calc(100vw - 2rem)";

/** Screenshots in a two-column grid. The first two are above the fold on mobile, so they load eagerly. */
export function ProjectGallery({ images }: { images: ContentImage[] }) {
  if (images.length === 0) return null;
  return (
    <ul aria-label={uiStrings.projectDetail.gallery} className="grid grid-cols-1 gap-10 md:grid-cols-2">
      {images.map((image, index) => (
        <li key={image.src} className="relative aspect-[43/30] overflow-hidden rounded-2xl">
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes={GALLERY_SIZES}
            loading={index < 2 ? "eager" : undefined}
            fetchPriority={index === 0 ? "high" : undefined}
            className="object-cover object-top"
          />
        </li>
      ))}
    </ul>
  );
}
