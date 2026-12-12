import { ListTree } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/button";
import { GlassPanel } from "@/components/glass-panel";
import { PageHeader } from "@/components/page-header";
import { AskForm } from "@/components/space/ask-form";
import { isDomain } from "@/components/space/domain-meta";
import { first, type SearchParams } from "@/lib/search-params";
import { requireMember } from "@/lib/session";

export const metadata: Metadata = { title: "Ask a question" };

export default async function AskPage({ searchParams }: { searchParams: SearchParams }) {
  await requireMember("/space/ask");
  const domain = first((await searchParams).domain);
  return (
    <>
      <PageHeader
        title="Say the unsaid."
        description="Write it the way it feels. People who’ve been there will answer, and nobody will know it was you."
        actions={
          <ButtonLink href="/space/questions" variant="secondary" leadingIcon={<ListTree aria-hidden />}>
            Your questions
          </ButtonLink>
        }
      />
      <GlassPanel padding="lg">
        <AskForm initialDomain={isDomain(domain) ? domain : undefined} />
      </GlassPanel>
    </>
  );
}
