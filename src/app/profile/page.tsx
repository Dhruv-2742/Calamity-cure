import { AppShell } from "@/components/AppShell";
import { ProfileForm } from "@/components/ProfileForm";
import { requireAuth } from "@/lib/auth";

export default async function ProfilePage() {
  const auth = await requireAuth();

  return (
    <AppShell auth={auth} activePath="/profile">
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-800 bg-[#0d1628] p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-white">Profile &amp; Access</h1>
        <p className="mt-1 text-sm text-slate-400">
          Update your contact details. Role elevation is protected by PostgreSQL triggers and
          can only be performed by an administrator.
        </p>

        <div className="mt-6">
          <ProfileForm profile={auth.profile} />
        </div>
      </div>
    </AppShell>
  );
}
