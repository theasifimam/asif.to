import { absoluteUrl } from "@/lib/seo";

export const metadata = {
  title: "FAQ",
  description: "Answers to common questions about asif.to courses, jobs, accounts and certificates.",
  alternates: { canonical: absoluteUrl("", "/faq") },
};

export default function FaqLayout({ children }) {
  return children;
}
