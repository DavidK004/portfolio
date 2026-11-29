import { getProfile } from "@/lib/content";

// Step-0 placeholder so the pipeline has a real page to test. home.md replaces it.
// The layout owns <main>, so the page renders a plain container.
export default async function HomePage() {
  const profile = await getProfile();
  return (
    <div className="grid min-h-dvh place-content-center gap-2 p-6 text-center">
      <h1 className="text-4xl font-bold text-fg">{profile.name}</h1>
      <p>{profile.role}</p>
    </div>
  );
}
