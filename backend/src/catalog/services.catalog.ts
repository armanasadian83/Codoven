export const SERVICES = [
  { id: "website", title: "طراحی و توسعه وب‌سایت" },
  { id: "telegram", title: "ربات تلگرام" },
  { id: "ai", title: "یکپارچه‌سازی هوش مصنوعی" },
  { id: "mobile", title: "اپلیکیشن موبایل" },
  { id: "wordpress", title: "وب‌سایت وردپرسی" },
  { id: "cms", title: "سیستم مدیریت محتوا" },
  { id: "crm", title: "راهکارهای CRM" },
] as const;

export const SERVICE_IDS: string[] = SERVICES.map((service) => service.id);
