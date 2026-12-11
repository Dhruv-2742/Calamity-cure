import Link from "next/link";
import {
  Activity,
  Bell,
  ClipboardList,
  FileWarning,
  LayoutDashboard,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserCircle,
} from "lucide-react";
import type { AuthContext } from "@/lib/auth";
import { formatLabel, roleBadgeClass } from "@/lib/constants";
import { SignOutButton } from "@/components/SignOutButton";

interface AppShellProps {
  auth: AuthContext;
  activePath: string;
  children: React.ReactNode;
}

export function AppShell({ auth, activePath, children }: AppShellProps) {
  const role = auth.profile.role;

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/reports", label: "Disaster Reports", icon: FileWarning },
    { href: "/reports/new", label: "New Report", icon: PlusCircle },
    { href: "/tasks", label: "Recovery Tasks", icon: ClipboardList },
    {
      href: "/notifications",
      label: "Notifications",
      icon: Bell,
      badge: auth.unreadNotifications,
    },
    ...(role === "agent" || role === "admin"
      ? [{ href: "/agent", label: "Agent Workspace", icon: UserCheck }]
      : []),
    ...(role === "admin"
      ? [{ href: "/admin", label: "Admin Command", icon: ShieldAlert }]
      : []),
    { href: "/profile", label: "Profile", icon: UserCircle },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#070d19] text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#0b1324]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 text-slate-50 font-semibold tracking-tight"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
                <Activity className="h-4 w-4" />
              </span>
              <span>CalamityCure</span>
            </Link>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${roleBadgeClass(
                role
              )}`}
            >
              <ShieldCheck className="h-3 w-3" />
              {formatLabel(role)}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <div className="text-xs font-medium text-slate-200">
                {auth.profile.full_name || auth.email}
              </div>
              <div className="text-[11px] text-slate-400">{auth.email}</div>
            </div>
            <SignOutButton />
          </div>
        </div>

        <nav className="border-t border-slate-800/70 bg-[#080f1d]">
          <div className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                activePath === item.href ||
                (item.href !== "/dashboard" &&
                  item.href !== "/reports/new" &&
                  activePath.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    isActive
                      ? "bg-cyan-500/15 text-cyan-200 border border-cyan-500/30"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white border border-transparent"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {children}
      </main>
    </div>
  );
}
