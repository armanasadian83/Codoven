import { services } from "./services";

export type ContactFields = {
  name: string;
  phone: string;
  services: string[];
  description: string;
};

export const initialContactFields: ContactFields = {
  name: "",
  phone: "",
  services: [],
  description: "",
};

export const contactSteps = [
  { title: "آشنایی", question: "چطور صدایتان کنیم؟", hint: "برای شروع، نام و نام خانوادگی خود را وارد کنید." },
  { title: "راه ارتباطی", question: "از چه شماره‌ای در ارتباط باشیم؟", hint: "شماره‌ای بنویسید که برای گفتگو درباره پروژه در دسترس باشد." },
  { title: "راهکارها", question: "به چه راهکارهایی نیاز دارید؟", hint: "می‌توانید یک یا چند سرویس را انتخاب کنید." },
  { title: "درباره پروژه", question: "چه چیزی را بهتر کنیم؟", hint: "کوتاه از نیاز، ایده یا چالشی که می‌خواهید حل کنید بگویید." },
  { title: "مرور و ارسال", question: "همه‌چیز برای شروع آماده است؟", hint: "یک نگاه آخر به درخواستتان بیندازید؛ هر بخش قابل ویرایش است." },
] as const;

export function normalizePhone(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\s()\-]/g, "");
}

export function validateContactStep(step: number, fields: ContactFields) {
  switch (step) {
    case 0:
      return (fields.name.trim().match(/\p{L}/gu)?.length ?? 0) >= 2 && fields.name.trim().length <= 100
        ? ""
        : "لطفاً نام خود را با حداقل ۲ حرف وارد کنید.";
    case 1:
      return /^\+?\d{8,15}$/.test(normalizePhone(fields.phone))
        ? ""
        : "لطفاً یک شماره تماس معتبر وارد کنید؛ مثلاً ۰۹۱۲۳۴۵۶۷۸۹.";
    case 2:
      return fields.services.length > 0 && fields.services.every((id) => services.some((service) => service.id === id))
        ? ""
        : "حداقل یک راهکار را انتخاب کنید.";
    case 3:
      return fields.description.trim().length >= 10 && fields.description.trim().length <= 2000
        ? ""
        : "لطفاً کمی بیشتر توضیح دهید؛ حداقل ۱۰ نویسه کافی است.";
    default:
      return "";
  }
}
