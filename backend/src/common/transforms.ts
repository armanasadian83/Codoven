import type { TransformFnParams } from "class-transformer";

export function trim({ value }: TransformFnParams) {
  return typeof value === "string" ? value.trim() : value;
}

export function email({ value }: TransformFnParams) {
  return typeof value === "string" ? value.trim().toLowerCase() : value;
}

export function phone({ value }: TransformFnParams) {
  if (typeof value !== "string") return value;
  return normalizePhone(value);
}

export function normalizePhone(value: string) {
  return value
    .trim()
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/[\s()\-]/g, "");
}

export function iso(value: Date | string) {
  return new Date(value).toISOString();
}
