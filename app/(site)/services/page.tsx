import type { Metadata } from "next";
import ServicesIndex from "@/components/services/ServicesIndex";

export const metadata: Metadata = {
  title: "سرویس‌ها | کدوون",
  description:
    "راهکارهای وب‌سایت، ربات تلگرام، هوش مصنوعی، اپلیکیشن موبایل، وردپرس، CMS و CRM کدوون؛ متناسب با ساختار و فرایندهای سازمان شما.",
};

export default function ServicesPage() {
  return <ServicesIndex />;
}
