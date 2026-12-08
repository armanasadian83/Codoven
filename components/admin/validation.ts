export function normalizePhone(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[\s()\-]/g, "");
}

export function validPhone(value: string) {
  return /^\+?\d{8,15}$/.test(value);
}

export function validName(value: string) {
  return value.length >= 2 && value.length <= 100 && (value.match(/\p{L}/gu)?.length ?? 0) >= 2;
}
