"use client";

import { useI18n } from "@/components/I18nProvider";

export default function Error({ error, reset }) {
  const { dict } = useI18n();
  const labels = dict?.error || {};

  return (
    <section className="hero">
      <h1>{labels.title || "Something went wrong"}</h1>
      <p className="lead">{labels.text}</p>
      {process.env.NODE_ENV !== "production" && <pre className="error-detail">{error.message}</pre>}
      <button type="button" onClick={() => reset()}>
        {labels.retry || "Try again"}
      </button>
    </section>
  );
}
