import { AuthPortalForm } from "@/components/AuthPortalForm";

export default async function AgentLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return <AuthPortalForm mode="agent-login" nextPath={params.next} />;
}
