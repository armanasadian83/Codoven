import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function PublicSiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site-page">
      <Header />
      <main id="main" className="site-main" tabIndex={-1}>{children}</main>
      <Footer />
    </div>
  );
}
