import { AuthPortalForm } from "@/components/AuthPortalForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const initialError =
    params.error === "account_disabled"
      ? "Your account has been deactivated. Contact an administrator."
      : params.error === "auth_callback_failed"
      ? "Email verification link could not be verified. Please try signing in."
      : undefined;

  return <AuthPortalForm mode="citizen-login" nextPath={params.next} initialError={initialError} />;
}
