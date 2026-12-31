import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageSkeleton } from "@/components/hisab/page-skeleton";
import { ContactScreen } from "@/components/screens/contact-screen";
import { getSnapshot, getToday } from "@/lib/data";
import { contactsWithBalances } from "@/lib/data/derive";

// Static: contacts are per user, so the title can't be prerendered with their name.
export const metadata: Metadata = { title: "Statement" };

/**
 * Contacts belong to each user, so none are known at build time. Cache Components
 * still needs one param to prerender the shell (the dock); this
 * placeholder is it, and it renders as not found.
 */
const PLACEHOLDER = "__placeholder__";
export function generateStaticParams() {
  return [{ contactId: PLACEHOLDER }];
}

export default function ContactPage({ params }: PageProps<"/ledger/[contactId]">) {
  return (
    <Suspense fallback={<PageSkeleton contact />}>
      <ContactStatement params={params} />
    </Suspense>
  );
}

async function ContactStatement({ params }: { params: PageProps<"/ledger/[contactId]">["params"] }) {
  const { contactId } = await params;
  if (contactId === PLACEHOLDER) notFound();
  const [snapshot, today] = await Promise.all([getSnapshot(), getToday()]);
  const contact = contactsWithBalances(snapshot).find((c) => c.id === contactId);
  if (!contact) notFound();
  return <ContactScreen snapshot={snapshot} contact={contact} today={today} />;
}
