import type { Metadata } from "next";
import ContactWizard from "@/components/contact/ContactWizard";

export const metadata: Metadata = {
  title: "تماس با ما | کدوون",
  description:
    "از چالش امروز سازمانتان بگویید؛ در چند قدم کوتاه، نیازها و راهکارهای موردنظرتان را با کدوون در میان بگذارید.",
};

export default function ContactPage() {
  return <ContactWizard />;
}
