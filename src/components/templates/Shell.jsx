// src/components/templates/Shell.jsx
// Header + <main> + Footer around every page (rendered once in app/[lang]/layout.jsx).
// Pages built with a page builder are full-bleed: <main> drops its container then.
import Header from "@/components/major/Header";
import Footer from "@/components/major/Footer";

export default function Shell({ children }) {
  return (
    <>
      <Header />
      <main className="page-container main min-w-0 has-[>[data-page-builder]]:max-w-none has-[>[data-page-builder]]:p-0 has-[>[data-entry]]:max-w-none has-[>[data-entry]]:p-0">
        {children}
      </main>
      <Footer />
    </>
  );
}
