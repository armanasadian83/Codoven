import type { Metadata } from "next";
import Admins from "@/components/admin/Admins";

export const metadata: Metadata = { title: "ادمین‌ها" };

export default function AdminsPage() {
  return <Admins />;
}
