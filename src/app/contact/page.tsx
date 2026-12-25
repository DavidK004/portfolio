import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/contact-form";
import { PageContent } from "@/components/page-content";
import { PageHeader } from "@/components/page-header";
import { getProfile, uiStrings } from "@/lib/content";
import { pageMetadata } from "@/lib/seo/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  return pageMetadata(
    { path: "/contact", title: uiStrings.contact.title, description: uiStrings.seo.contactDescription },
    profile,
  );
}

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
