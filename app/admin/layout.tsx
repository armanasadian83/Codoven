import type { Metadata } from "next";
import AdminAuth from "@/components/admin/AdminAuth";

export const metadata: Metadata = {
  title: { default: "پنل مدیریت | کدوون", template: "%s | پنل کدوون" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminAuth>{children}</AdminAuth>;
}
