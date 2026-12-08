import type { Metadata } from "next";
import ComparisonWorkspace from "@/components/compare/ComparisonWorkspace";
import {
  comparisonGroups,
  getComparisonHref,
  sanitizeCompareIds,
} from "@/lib/comparison";

export const metadata: Metadata = {
  title: "مقایسه راهکارها | کدوون",
  description:
    "راهکارهای کدوون را از نظر کاربرد، فرایندهای سازمان، یکپارچه‌سازی و مسیر توسعه کنار هم مقایسه کنید و انتخابتان را به اشتراک بگذارید.",
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const ids = sanitizeCompareIds(params.services, params.services === undefined);
  const rawGroup = Array.isArray(params.group) ? params.group[0] : params.group;
  const group = comparisonGroups.find((item) => item.id === rawGroup)?.id ?? "all";
  const differencesOnly = ids.length >= 2 && params.differences === "1";

  return (
    <ComparisonWorkspace
      key={getComparisonHref(ids, differencesOnly, group)}
      initialIds={ids}
      initialGroup={group}
      initialDifferencesOnly={differencesOnly}
    />
  );
}
