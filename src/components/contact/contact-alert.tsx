import { splitAtPlaceholder } from "@/lib/text/template";

/** An alert sentence whose `{email}` placeholder becomes a `mailto:` link showing the address. */
export function ContactAlert({ template, email }: { template: string; email: string }) {
  const [before, after] = splitAtPlaceholder(template, "email");
  return (
    <p className="rounded-2xl border border-danger bg-surface p-4 text-[1rem]/6 text-fg">
      {before}
      <a href={`mailto:${email}`} className="text-fg underline hover:text-primary">
        {email}
      </a>
      {after}
    </p>
  );
}
