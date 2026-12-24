"use client";

import { useState, type FormEvent } from "react";
import { CONTACT_EMAIL } from "@/content/site";
import styles from "./contact.module.css";

type Status =
  | { state: "idle" | "sending" | "sent" }
  | { state: "failed"; reason: string; mailto: string };

export default function ContactForm() {
  const [status, setStatus] = useState<Status>({ state: "idle" });

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    setStatus({ state: "sending" });

    let reason = "";
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.ok) {
        form.reset();
        setStatus({ state: "sent" });
        return;
      }
      // A platform error page is not JSON, so don't assume it is.
      const result = await response.json().catch(() => null);
      // Only a rejected field is something the sender can put right.
      if (response.status === 400 && result?.error) reason = result.error;
    } catch {
      // Offline or blocked. The email link below still works.
    }

    // What was typed stays in the form, and goes into the email draft too.
    const subject = encodeURIComponent(`Message from ${data.name}`);
    const body = encodeURIComponent(`${data.message}\n\n${data.name}\n${data.email}`);
    setStatus({ state: "failed", reason, mailto: `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}` });
  };

  return (
    <form className={styles.form} onSubmit={submit}>
      <div className={styles.pair}>
        <label className={styles.field}>
          <span>Your name</span>
          <input name="name" autoComplete="name" required maxLength={120} />
        </label>
        <label className={styles.field}>
          <span>Your email</span>
          <input name="email" type="email" autoComplete="email" required maxLength={254} />
        </label>
      </div>
      <label className={styles.field}>
        <span>Message</span>
        <textarea name="message" rows={4} required maxLength={5000} />
      </label>

      {/* Left empty by people; automated form fillers complete it. */}
      <div className={styles.trap} aria-hidden="true">
        <label>
          Referral code
          <input name="referral_code" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className={styles.actions}>
        <button type="submit" className={`btn btn-solid ${styles.send}`} disabled={status.state === "sending"} data-magnetic>
          {status.state === "sending" ? "Sending…" : "Send message"}
        </button>
        <p role="status" className={styles.status}>
          {status.state === "sent" ? "Message sent." : null}
          {status.state === "failed" ? (
            <>
              Not sent. {status.reason} <a href={status.mailto}>Email me instead.</a>
            </>
          ) : null}
        </p>
      </div>
    </form>
  );
}
