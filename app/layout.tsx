import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const vazirmatn = localFont({
  src: "../public/fonts/Vazirmatn-Variable.woff2",
  variable: "--font-vazirmatn",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "کدوون | زیرساخت دیجیتال برای سازمان‌ها و شرکت‌ها",
  description:
    "کدوون؛ طراحی وب‌سایت، اتوماسیون و راهکارهای نرم‌افزاری برای اتصال فرایندها، یکپارچگی اطلاعات و هماهنگی تیم‌ها در سازمان‌ها و شرکت‌ها.",
  applicationName: "Codoven",
  openGraph: {
    title: "کدوون | فناوری در خدمت نظم و رشد سازمان شما",
    description:
      "از شناخت شیوه کار سازمان تا طراحی وب‌سایت و اتوماسیون؛ برای فرایندهای قابل پیگیری، اطلاعات به‌هم‌پیوسته و تیم‌های هماهنگ.",
    locale: "fa_IR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#81D4FA",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body>{children}</body>
    </html>
  );
}
