import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminAuth from "@/components/admin/AdminAuth";
import { readAdminEntry } from "@/lib/admin/server-entry";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "پنل مدیریت | کدوون", template: "%s | پنل کدوون" },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ adminEntry: string }> }) {
  const { adminEntry } = await params;
  const configured = readAdminEntry();
  if (!configured || adminEntry !== configured) notFound();
  return <AdminAuth basePath={`/${configured}`}>{children}</AdminAuth>;
}
