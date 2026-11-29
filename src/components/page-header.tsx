import { HEADING_CLASS_NAME } from "@/components/section-heading";

/** Page title (`h1`) immediately followed by its subtitle. */
export function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mx-auto flex w-full max-w-175 flex-col items-center gap-2">
      <h1 className={HEADING_CLASS_NAME}>{title}</h1>
      <p className="text-center text-[1rem]/6 font-semibold text-muted">{subtitle}</p>
    </div>
  );
}
