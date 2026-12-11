import { AuthPortalForm } from "@/components/AuthPortalForm";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return <AuthPortalForm mode="admin-login" nextPath={params.next} />;
}
