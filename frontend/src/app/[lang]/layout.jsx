import { Montserrat } from "next/font/google";
import { notFound } from "next/navigation";
import Shell from "@/components/templates/Shell";
import I18nProvider from "@/components/I18nProvider";
import ContactFormHandler from "@/components/ContactFormHandler";
import { getCurrentLanguage, getDictionary, getLanguages, isValidLanguage } from "@/lib/i18n";
import { getSiteInfo } from "@/lib/wordpress";
import { stripHtml } from "@/lib/utils";
import "../globals.css";

const montserrat = Montserrat({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-montserrat",
});

/** One static build per active WPML language. */
export async function generateStaticParams() {
  const { languages } = await getLanguages();
  return languages.map((l) => ({ lang: l.slug }));
}

export async function generateMetadata() {
  const site = await getSiteInfo();
  const name = stripHtml(site.name);

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
    title: { default: name, template: `%s | ${name}` },
    description: stripHtml(site.description),
  };
}

export default async function RootLayout({ children }) {
  if (!(await isValidLanguage())) notFound();

  const language = await getCurrentLanguage();
  const [{ languages }, dict] = await Promise.all([getLanguages(), getDictionary(language)]);

  return (
    <html lang={language.hreflang} className={montserrat.variable}>
      <body suppressHydrationWarning>
        <I18nProvider
          language={language}
          languages={languages}
          dict={{ form: dict.form, error: dict.error }}
        >
          <Shell>{children}</Shell>
          <ContactFormHandler />
        </I18nProvider>
      </body>
    </html>
  );
}
