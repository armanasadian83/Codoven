import {
  catalogServices,
  normalizeSearch,
  type CatalogService,
  type ServiceId,
} from "./discovery";

export const MAX_COMPARE_SERVICES = 3;
export const DEFAULT_COMPARE_IDS: ServiceId[] = ["website", "wordpress"];

export type ComparisonGroup = "all" | "scope" | "workflow" | "delivery";
export type ComparisonCriterion = {
  id: string;
  label: string;
  group: Exclude<ComparisonGroup, "all">;
  getValue: (service: CatalogService) => string;
};

export const comparisonGroups: { id: ComparisonGroup; label: string }[] = [
  { id: "all", label: "همه معیارها" },
  { id: "scope", label: "کاربرد و دامنه" },
  { id: "workflow", label: "فرایند و اتصال" },
  { id: "delivery", label: "اجرا و توسعه" },
];

export const comparisonPresets: {
  id: string;
  label: string;
  description: string;
  serviceIds: ServiceId[];
}[] = [
  {
    id: "web",
    label: "وب‌سایت یا وردپرس",
    description: "دو مسیر برای حضور دیجیتال و ارائه سرویس‌ها",
    serviceIds: ["website", "wordpress"],
  },
  {
    id: "organization",
    label: "زیرساخت سازمانی",
    description: "وب‌سایت، محتوا و ارتباط با مشتری در کنار هم",
    serviceIds: ["website", "cms", "crm"],
  },
  {
    id: "automation",
    label: "اتوماسیون و هوش مصنوعی",
    description: "دو راهکار برای سامان دادن به کارهای تکراری",
    serviceIds: ["telegram", "ai"],
  },
];

// These concise descriptions summarize the existing service-page scope.
// A connection is an area to investigate, rather than a blanket guarantee.
const connections: Record<ServiceId, string> = {
  website: "اتصال به سامانه‌ها پس از بررسی API و دسترسی",
  telegram: "اتصال ربات به ابزارهای سازمان از طریق API",
  ai: "اتصال منابع دانش و ابزارها با دسترسی مشخص",
  mobile: "اتصال اپلیکیشن به پنل و سامانه‌های شرکت",
  wordpress: "اتصال‌های موردنیاز پس از بررسی افزونه و سامانه",
  cms: "توزیع محتوا در کانال‌های توافق‌شده و قابل اتصال",
  crm: "تبادل داده با مسیرهای ورود مشتری و ابزارهای سازمان",
};

const startingPoints: Record<ServiceId, string> = {
  website: "شناخت مخاطبان و درخواست‌های ورودی وب‌سایت",
  telegram: "تعیین کاربران، سناریوها و مسئول پاسخ‌گویی",
  ai: "تعریف مسئله، نمونه داده و معیار ارزیابی",
  mobile: "شناخت کاربران، کاربرد اپ و سامانه‌های مرتبط",
  wordpress: "مشخص کردن نوع وب‌سایت، محتوا و امکانات فروش",
  cms: "تعریف مدل محتوا، نقش‌ها و گردش تأیید",
  crm: "شناخت مراحل فروش، داده مشتریان و مسئولیت تیم",
};

export const comparisonCriteria: ComparisonCriterion[] = [
  {
    id: "audience",
    label: "مناسب برای",
    group: "scope",
    getValue: (service) => service.comparison.audience,
  },
  {
    id: "platform",
    label: "بستر راهکار",
    group: "scope",
    getValue: (service) => service.platform,
  },
  {
    id: "output",
    label: "خروجی اصلی",
    group: "scope",
    getValue: (service) => service.comparison.output,
  },
  {
    id: "purpose",
    label: "نقش در سازمان",
    group: "scope",
    getValue: (service) => service.summary,
  },
  {
    id: "content",
    label: "مدیریت محتوا و اطلاعات",
    group: "workflow",
    getValue: (service) => service.comparison.content,
  },
  {
    id: "primary-capability",
    label: "قابلیت محوری",
    group: "workflow",
    getValue: (service) => service.features[0],
  },
  {
    id: "team-workflow",
    label: "همراهی با جریان کار",
    group: "workflow",
    getValue: (service) => service.features[1],
  },
  {
    id: "connections",
    label: "مسیر یکپارچه‌سازی",
    group: "workflow",
    getValue: (service) => connections[service.id],
  },
  {
    id: "delivery",
    label: "روش اجرا",
    group: "delivery",
    getValue: (service) => service.comparison.delivery,
  },
  {
    id: "customization",
    label: "سطح سفارشی‌سازی",
    group: "delivery",
    getValue: (service) => service.comparison.customization,
  },
  {
    id: "starting-point",
    label: "نقطه شروع بررسی",
    group: "delivery",
    getValue: (service) => startingPoints[service.id],
  },
  {
    id: "tailored-design",
    label: "طراحی متناسب با نیاز",
    group: "delivery",
    getValue: () => "بر اساس نیاز و محدوده توافق‌شده پروژه",
  },
];

const validServiceIds = new Set<string>(catalogServices.map(({ id }) => id));
const serviceById = new Map(catalogServices.map((service) => [service.id, service]));

/** Use fallback=false for explicit query parameters and deliberate empty state. */
export function sanitizeCompareIds(
  input: string | readonly string[] | undefined,
  fallback = true,
): ServiceId[] {
  const values = input === undefined ? [] : typeof input === "string" ? [input] : input;
  const ids = [...new Set(values.flatMap((value) => value.split(",").map((id) => id.trim())))]
    .filter((id): id is ServiceId => validServiceIds.has(id))
    .slice(0, MAX_COMPARE_SERVICES);

  return ids.length > 0 || !fallback ? ids : [...DEFAULT_COMPARE_IDS];
}

export function getComparisonHref(
  ids: readonly string[],
  differencesOnly = false,
  group: ComparisonGroup = "all",
) {
  const params = new URLSearchParams();
  // Keep services= even for an empty selection so reloading cannot restore defaults.
  params.set("services", sanitizeCompareIds(ids, false).join(","));
  if (differencesOnly) params.set("differences", "1");
  if (group !== "all" && comparisonGroups.some((item) => item.id === group)) {
    params.set("group", group);
  }
  return `/compare?${params.toString()}`;
}

export function getVisibleComparisonRows(
  ids: readonly string[],
  group: ComparisonGroup = "all",
  differencesOnly = false,
): ComparisonCriterion[] {
  const selectedServices = sanitizeCompareIds(ids, false).map((id) => serviceById.get(id)!);
  return comparisonCriteria.filter((criterion) => {
    if (group !== "all" && criterion.group !== group) return false;
    if (!differencesOnly || selectedServices.length < 2) return true;
    const values = selectedServices.map((service) => normalizeSearch(criterion.getValue(service)));
    return new Set(values).size > 1;
  });
}
