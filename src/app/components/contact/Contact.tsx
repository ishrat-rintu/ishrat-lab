import { ArrowUpRight } from "lucide-react";
import { COPY } from "@/content/copy";
import { CONTACT_EMAIL, GITHUB_URL, LINKEDIN_URL } from "@/content/site";
import { personalInfo } from "@/data";
import ContactForm from "./ContactForm";
import CopyAddress from "./CopyAddress";
import LocalTime from "./LocalTime";
import styles from "./contact.module.css";

const ELSEWHERE = [
  { name: "GitHub", href: GITHUB_URL },
  { name: "LinkedIn", href: LINKEDIN_URL },
];

export default function Contact() {
  return (
    <section id="contact" className={`surface-blue section ${styles.contact}`} aria-labelledby="contact-title">
      <div className="wrap">
        <h2 id="contact-title" className="heading-section" data-reveal="lines">
          {COPY.contact.heading}
        </h2>
        <p className={styles.intro}>{COPY.contact.text}</p>

        <div className={styles.direct}>
          <a className={styles.email} href={`mailto:${CONTACT_EMAIL}`}>
            {CONTACT_EMAIL}
          </a>
          <CopyAddress address={CONTACT_EMAIL} />
        </div>

        <div className="grid-12">
          <ContactForm />
          <dl className={styles.where}>
            <div>
              <dt>Based in</dt>
              <dd>{personalInfo.location}</dd>
            </div>
            <div>
              <dt>Time there now</dt>
              <dd>
                <LocalTime />
              </dd>
            </div>
            <div>
              <dt>Elsewhere</dt>
              <dd className={styles.links}>
                {ELSEWHERE.map((link) => (
                  <a key={link.name} className="link" href={link.href} target="_blank" rel="noreferrer">
                    {link.name} <span className="sr-only">(opens in a new tab)</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                ))}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
