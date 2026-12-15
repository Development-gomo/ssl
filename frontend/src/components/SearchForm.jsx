import Form from "next/form";

/**
 * @param {string} action  localized search path, e.g. "/en/search"
 * @param {object} labels  dict.search
 */
export default function SearchForm({ action, labels, defaultValue = "" }) {
  return (
    <Form action={action} className="search-form">
      <input
        type="search"
        name="q"
        defaultValue={defaultValue}
        placeholder={labels.placeholder}
        aria-label={labels.title}
        required
      />
      <button type="submit">{labels.button}</button>
    </Form>
  );
}
