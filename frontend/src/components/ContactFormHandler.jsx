"use client";

import { useEffect } from "react";
import { useI18n } from "./I18nProvider";

const STATUS_CLASS = {
  mail_sent: "sent",
  validation_failed: "invalid",
  acceptance_missing: "unaccepted",
  spam: "spam",
  aborted: "aborted",
  mail_failed: "failed",
};

function clearErrors(form) {
  form.querySelectorAll(".wpcf7-not-valid-tip").forEach((el) => el.remove());
  form.querySelectorAll(".wpcf7-not-valid").forEach((el) => {
    el.classList.remove("wpcf7-not-valid");
    el.removeAttribute("aria-invalid");
  });
}

function setStatus(form, status) {
  form.classList.remove("init", "submitting", ...Object.values(STATUS_CLASS));
  form.classList.add(status);
  form.dataset.status = status;
}

function showMessage(form, message) {
  let output = form.querySelector(".wpcf7-response-output");
  if (!output) {
    output = document.createElement("div");
    output.className = "wpcf7-response-output";
    form.appendChild(output);
  }
  output.removeAttribute("aria-hidden");
  output.setAttribute("role", "alert");
  output.textContent = message || "";
}

function showFieldErrors(form, invalidFields = []) {
  let first = null;
  for (const { field, message } of invalidFields) {
    const wrap = form.querySelector(`.wpcf7-form-control-wrap[data-name="${CSS.escape(field)}"]`);
    if (!wrap) continue;

    const control = wrap.querySelector(".wpcf7-form-control") || wrap.querySelector("input, select, textarea");
    if (control) {
      control.classList.add("wpcf7-not-valid");
      control.setAttribute("aria-invalid", "true");
      first ??= control.matches("input, select, textarea") ? control : control.querySelector("input");
    }

    const tip = document.createElement("span");
    tip.className = "wpcf7-not-valid-tip";
    tip.setAttribute("aria-hidden", "true");
    tip.textContent = message;
    wrap.appendChild(tip);
  }
  first?.focus();
}

/** Re-emit Contact Form 7's DOM events so GTM / analytics setups keep working. */
function emit(form, name, detail) {
  (form.closest(".wpcf7") || form).dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
}

/**
 * Handles every Contact Form 7 form on the page — forms placed in WordPress
 * content with the [contact-form-7] shortcode as well as <ContactForm />.
 * Submissions are sent through /api/contact to CF7's REST API, so CF7's
 * own validation, mail settings and messages apply.
 */
export default function ContactFormHandler() {
  const { dict } = useI18n();
  const labels = dict?.form || {};

  useEffect(() => {
    async function onSubmit(event) {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.classList.contains("wpcf7-form")) return;
      event.preventDefault();
      if (form.dataset.status === "submitting") return;

      const submit = form.querySelector('[type="submit"]');
      const originalLabel = submit?.value || submit?.textContent;

      clearErrors(form);
      setStatus(form, "submitting");
      form.setAttribute("aria-busy", "true");
      if (submit) {
        submit.disabled = true;
        if (submit.tagName === "INPUT") submit.value = labels.sending || originalLabel;
      }

      let data;
      try {
        const res = await fetch("/api/contact", { method: "POST", body: new FormData(form) });
        data = await res.json();
      } catch {
        data = { status: "mail_failed", message: labels.networkError };
      }

      const status = STATUS_CLASS[data.status] || "failed";
      setStatus(form, status);
      showMessage(form, data.message || labels.networkError);
      showFieldErrors(form, data.invalid_fields);

      form.removeAttribute("aria-busy");
      if (submit) {
        submit.disabled = false;
        if (submit.tagName === "INPUT") submit.value = originalLabel;
      }

      emit(form, "wpcf7submit", data);
      if (data.status === "mail_sent") {
        form.reset();
        emit(form, "wpcf7mailsent", data);
      } else if (data.status === "validation_failed") {
        emit(form, "wpcf7invalid", data);
      } else if (data.status === "spam") {
        emit(form, "wpcf7spam", data);
      } else {
        emit(form, "wpcf7mailfailed", data);
      }
    }

    document.addEventListener("submit", onSubmit);
    return () => document.removeEventListener("submit", onSubmit);
  }, [labels.sending, labels.networkError]);

  return null;
}
