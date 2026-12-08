import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function PublicSiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="site-main" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
