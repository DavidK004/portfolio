import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/contact-form";
import { PageContent } from "@/components/page-content";
import { PageHeader } from "@/components/page-header";
import { getProfile, uiStrings } from "@/lib/content";

export const metadata: Metadata = { title: uiStrings.contact.title };

export default async function ContactPage() {
  const profile = await getProfile();
  return (
    <PageContent>
      <div className="flex flex-col gap-10">
        <PageHeader title={uiStrings.contact.title} subtitle={uiStrings.contact.subtitle} />
        <ContactForm email={profile.email} />
      </div>
    </PageContent>
  );
}
