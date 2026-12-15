import Link from "next/link";
import SearchForm from "@/components/SearchForm";
import { getCurrentLanguage, getDictionary, localizePath } from "@/lib/i18n";

export default async function NotFound() {
  const language = await getCurrentLanguage();
  const dict = await getDictionary(language);

  return (
    <section className="hero">
      <h1>{dict.notFound.title}</h1>
      <p className="lead">{dict.notFound.text}</p>
      <SearchForm action={localizePath("/search", language)} labels={dict.search} />
      <p>
        <Link href={localizePath("/", language)}>{dict.notFound.backHome}</Link>
      </p>
    </section>
  );
}
