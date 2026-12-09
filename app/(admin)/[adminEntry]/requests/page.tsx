import type { Metadata } from "next";
import Requests from "@/components/admin/Requests";

export const metadata: Metadata = { title: "درخواست‌ها" };

export default function RequestsPage() {
  return <Requests />;
}
