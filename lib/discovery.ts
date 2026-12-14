import { services } from "./services";

export type ServiceId = (typeof services)[number]["id"];
export type ComparisonFields = {
  audience: string;
  delivery: string;
  content: string;
  customization: string;
  output: string;
};
type ServiceDetails = {
  summary: string;
  platform: string;
  features: string[];
  keywords: string[];
  comparison: ComparisonFields;
};

const details: Record<ServiceId, ServiceDetails> = {
  website: {
    summary:
      "وب‌سایتی متصل به فرایندهای شرکت شما؛ از معرفی سرویس‌ها تا ثبت و پیگیری درخواست‌ها.",
    platform: "وب اختصاصی",
    features: [
      "طراحی واکنش‌گرا و متناسب با برند",
      "ثبت و پیگیری درخواست‌ها",
      "اتصال به سامانه‌ها و API",
    ],
    keywords: [
      "سایت",
      "وبسایت",
      "فروشگاه",
      "شرکتی",
      "سازمانی",
      "website",
      "web",
      "nextjs",
      "react",
    ],
    comparison: {
      audience: "نیازهای اختصاصی کسب‌وکار",
      delivery: "کدنویسی اختصاصی",
      content: "متناسب با نیاز پروژه",
      customization: "متناسب با فرایندهای کسب‌وکار",
      output: "وب‌سایت یا وب‌اپلیکیشن",
    },
  },
  telegram: {
    summary:
      "ارتباط با مشتریان و دریافت درخواست‌ها در تلگرام، در امتداد فرایندها و ابزارهای سازمان شما.",
    platform: "Telegram",
    features: [
      "ثبت سفارش و پیگیری درخواست‌ها",
      "پاسخ‌گویی و اطلاع‌رسانی",
      "اتصال به ابزارهای کسب‌وکار",
    ],
    keywords: [
      "بات",
      "تلگرام",
      "سفارش",
      "اتوماسیون",
      "فرایند",
      "پاسخگویی",
      "bot",
      "telegram",
    ],
    comparison: {
      audience: "کسب‌وکارهای فعال در تلگرام",
      delivery: "ربات اختصاصی تلگرام",
      content: "فرمان‌ها و پیام‌های قابل مدیریت",
      customization: "متناسب با سناریوهای ربات",
      output: "ربات متصل به سرویس‌های شما",
    },
  },
  ai: {
    summary:
      "هوش مصنوعی در جریان واقعی کار؛ برای جست‌وجوی اطلاعات، پردازش محتوا و خودکارسازی کارهای تکراری تیم‌ها.",
    platform: "یکپارچه‌سازی هوشمند",
    features: [
      "دستیار گفت‌وگو و جست‌وجو",
      "پردازش و تولید محتوا",
      "خودکارسازی کارهای تکراری",
    ],
    keywords: [
      "هوش مصنوعی",
      "هوشمند",
      "دستیار",
      "چت بات",
      "اتوماسیون",
      "سازمانی",
      "فرایند",
      "ai",
      "automation",
      "chatbot",
    ],
    comparison: {
      audience: "تیم‌هایی با فرایندهای تکراری",
      delivery: "اتصال مدل‌ها و ابزارهای هوشمند",
      content: "داده و محتوا براساس نیاز پروژه",
      customization: "متناسب با داده و جریان کار",
      output: "قابلیت هوشمند در سامانه شما",
    },
  },
  mobile: {
    summary:
      "دسترسی همکاران و مشتریان به سرویس‌ها و سامانه‌های شرکت، در یک تجربه موبایلی متصل به ساختار شما.",
    platform: "Android و iOS",
    features: [
      "رابط کاربری متناسب با کاربران",
      "اتصال به وب‌سایت و سامانه‌ها",
      "امکانات متناسب با محصول",
    ],
    keywords: [
      "اپ",
      "برنامه",
      "موبایل",
      "اندروید",
      "آیفون",
      "app",
      "android",
      "ios",
      "mobile",
    ],
    comparison: {
      audience: "محصولات و سرویس‌های موبایلی",
      delivery: "توسعه اپلیکیشن موبایل",
      content: "متصل به پنل یا سامانه پروژه",
      customization: "متناسب با تجربه کاربری محصول",
      output: "اپلیکیشن Android یا iOS",
    },
  },
  wordpress: {
    summary:
      "وب‌سایت شرکتی یا فروشگاه وردپرسی، با ساختار محتوای روشن و امکان مدیریت روزمره توسط تیم شما.",
    platform: "WordPress",
    features: [
      "طراحی هماهنگ با هویت برند",
      "امکانات فروشگاهی WooCommerce",
      "مدیریت محتوا با پنل وردپرس",
    ],
    keywords: [
      "سایت",
      "وردپرس",
      "فروشگاه",
      "ووکامرس",
      "شرکتی",
      "wordpress",
      "woocommerce",
      "shop",
    ],
    comparison: {
      audience: "سایت شرکتی یا فروشگاه آنلاین",
      delivery: "WordPress و WooCommerce",
      content: "پنل آماده وردپرس",
      customization: "قالب و افزونه، قابل توسعه",
      output: "سایت شرکتی یا فروشگاه",
    },
  },
  cms: {
    summary:
      "سامان‌دهی تولید، تأیید و انتشار محتوا در پنلی متناسب با نقش‌ها و گردش کار سازمان شما.",
    platform: "پنل اختصاصی",
    features: [
      "مدیریت محتوا و صفحات",
      "سطوح دسترسی و گردش کار",
      "توسعه ماژول‌های متناسب با تیم",
    ],
    keywords: [
      "محتوا",
      "پنل",
      "مدیریت",
      "سازمانی",
      "اتوماسیون",
      "فرایند",
      "گردش کار",
      "cms",
      "content",
      "dashboard",
    ],
    comparison: {
      audience: "تیم‌های تولید و مدیریت محتوا",
      delivery: "پنل مدیریت اختصاصی",
      content: "گردش کار و سطح دسترسی",
      customization: "متناسب با فرایندهای تیم",
      output: "سامانه مدیریت محتوا",
    },
  },
  crm: {
    summary:
      "اطلاعات مشتریان، فرصت‌های فروش و مسئولیت‌های تیم در یک مسیر مشترک و قابل پیگیری.",
    platform: "مدیریت ارتباط با مشتری",
    features: [
      "مدیریت اطلاعات مشتریان",
      "پیگیری مراحل فروش",
      "گزارش‌گیری از فعالیت‌های تیم",
    ],
    keywords: [
      "مشتری",
      "فروش",
      "پیگیری",
      "سازمانی",
      "اتوماسیون",
      "فرایند",
      "سی آر ام",
      "یکپارچه‌سازی",
      "crm",
      "customer",
      "sales",
    ],
    comparison: {
      audience: "تیم‌های فروش و ارتباط با مشتری",
      delivery: "راهکار متناسب با فرایند فروش",
      content: "اطلاعات و سوابق مشتریان",
      customization: "متناسب با مراحل و نقش‌های تیم",
      output: "سامانه مدیریت مشتریان",
    },
  },
};

export const catalogServices = services.map((service) => ({
  ...service,
  ...details[service.id],
}));
export type CatalogService = (typeof catalogServices)[number];
export const categories: {
  id: string;
  label: string;
  ids: readonly ServiceId[];
}[] = [
  { id: "web", label: "وب و فروشگاه", ids: ["website", "wordpress", "cms"] },
  {
    id: "automation",
    label: "اتوماسیون و هوش مصنوعی",
    ids: ["telegram", "ai"],
  },
  {
    id: "business",
    label: "نرم‌افزار سازمانی",
    ids: ["crm", "cms", "website"],
  },
  { id: "mobile", label: "اپلیکیشن موبایل", ids: ["mobile"] },
  { id: "all", label: "همه سرویس‌ها", ids: services.map(({ id }) => id) },
];

export const comparisonRows: { key: keyof ComparisonFields; label: string }[] =
  [
    { key: "audience", label: "مناسب برای" },
    { key: "delivery", label: "روش اجرا" },
    { key: "content", label: "مدیریت محتوا" },
    { key: "customization", label: "سطح سفارشی‌سازی" },
    { key: "output", label: "خروجی اصلی" },
  ];

export function normalizeSearch(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/ي|ى/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[\u200c\u200d_-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function searchServices(query: string) {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  return catalogServices.filter((service) => {
    const text = normalizeSearch(
      [
        service.title,
        service.summary,
        service.platform,
        ...service.keywords,
      ].join(" "),
    );
    const compactText = text.replace(/ /g, "");
    return words.every(
      (word) => text.includes(word) || compactText.includes(word),
    );
  });
}

export type GuideAnswers = {
  goal: "presence" | "sell" | "automate" | "customers" | "content";
  platform: "web" | "telegram" | "mobile" | "unsure";
  audience: "organization" | "shop" | "company";
};

export function recommendServices(answers: GuideAnswers): ServiceId[] {
  const scores = Object.fromEntries(
    services.map(({ id }) => [id, 0]),
  ) as Record<ServiceId, number>;
  const goalScores: Record<
    GuideAnswers["goal"],
    Partial<Record<ServiceId, number>>
  > = {
    presence: { website: 8, wordpress: 6, cms: 2 },
    sell: { wordpress: 8, website: 7, telegram: 2 },
    automate: { ai: 8, telegram: 7, crm: 3 },
    customers: { crm: 9, telegram: 4, ai: 3 },
    content: { cms: 9, wordpress: 6, website: 3 },
  };
  for (const [id, score] of Object.entries(goalScores[answers.goal]))
    scores[id as ServiceId] += score ?? 0;
  if (answers.platform === "mobile") scores.mobile += 14;
  if (answers.platform === "telegram") scores.telegram += 14;
  if (answers.platform === "web") {
    scores.website += 3;
    scores.wordpress += 3;
    scores.cms += 2;
  }
  if (answers.audience === "organization") {
    scores.crm += 2;
    scores.cms += 2;
    scores.ai += 1;
  }
  if (answers.audience === "shop") {
    scores.wordpress += 3;
    scores.website += 2;
    scores.telegram += 1;
  }
  if (answers.audience === "company") {
    scores.website += 2;
    scores.crm += 1;
  }
  return [...catalogServices]
    .sort((a, b) => scores[b.id] - scores[a.id])
    .slice(0, 3)
    .map(({ id }) => id);
}
