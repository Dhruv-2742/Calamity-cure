import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CalamityCure | Disaster Response & Recovery Operations",
  description:
    "Role-based disaster reporting, AI triage, priority scoring, and recovery task coordination backed by Supabase.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-[#070d19] text-slate-100 flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}
