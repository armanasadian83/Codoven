import Link from "next/link";
import Wordmark from "@/components/Wordmark";

const navigation = [
  { href: "/", label: "خانه" },
  { href: "/services", label: "سرویس‌ها" },
  { href: "/compare", label: "مقایسه" },
  { href: "/process", label: "مسیر همکاری" },
  { href: "/about", label: "درباره ما" },
  { href: "/contact", label: "تماس با ما" },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer container">
      <div className="footer-main">
        <div>
          <Link href="/" aria-label="کدوون، خانه">
            <Wordmark />
          </Link>
          <p>برای نظم امروز و رشد فردای سازمان شما.</p>
        </div>
        <div className="footer-links">
          <nav aria-label="پیوندهای پایین صفحه">
            {navigation.map(({ href, label }) => (
              <Link href={href} key={href}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <div className="footer-bottom" dir="ltr" lang="en">
        <p>© {year} Codoven. All rights reserved.</p>
        <p>
          Powered by <Link href="/">Codoven</Link>
        </p>
      </div>
    </footer>
  );
}
