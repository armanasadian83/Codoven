import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { services } from "@/lib/services";
import { catalogServices } from "@/lib/discovery";
import { servicePages } from "@/lib/service-pages";
import ServiceDetail from "@/components/services/ServiceDetail";

type ServicePageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return services.map(({ id }) => ({ slug: id }));
}

export async function generateMetadata({
  params,
}: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = services.find(({ id }) => id === slug);
  if (!service) notFound();

  return {
    title: `${service.title} | کدوون`,
    description: servicePages[service.id].intro,
    openGraph: {
      title: `${service.title} برای سازمان‌ها | کدوون`,
      description: servicePages[service.id].intro,
      locale: "fa_IR",
      type: "website",
    },
  };
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;
  const service = catalogServices.find(({ id }) => id === slug);
  if (!service) notFound();
  return <ServiceDetail service={service} content={servicePages[service.id]} />;
}
