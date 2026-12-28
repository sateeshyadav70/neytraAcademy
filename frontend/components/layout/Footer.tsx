import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { ArrowUp, Instagram, Linkedin, Mail, Phone, X as XIcon, Youtube } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";

const footerLinks: [string, string][] = [
  ["Home", "/"],
  ["Aptitude Practice", "/practice/arithmetic-aptitude"],
  ["Reasoning", "/practice/logical-reasoning"],
  ["Verbal Ability", "/practice/verbal-ability"],
  ["General Knowledge", "/practice/general-knowledge"],
  ["Current Affairs", "/current-affairs"],
  ["Programming", "/practice/programming"],
  ["Online Tests", "/online-test"],
  ["Interview Prep", "/interview"],
  ["Technical Interview", "/technical-interview"],
  ["Group Discussion", "/group-discussion"],
  ["Placement Papers", "/placement-papers"],
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <section className="footer-brand" aria-labelledby="footer-brand-title">
            <Link className="footer-logo" href="/" id="footer-brand-title">
              <span className="footer-logo-mark" aria-hidden="true"><BrandMark /></span>
              <span>{APP_NAME}</span>
            </Link>
            <p>{APP_TAGLINE}</p>
            <p className="footer-note">
              Learn, practice, and get ready for your next opportunity.
            </p>
          </section>

          <nav className="footer-navigation" aria-label="Footer navigation">
            <h2>Explore</h2>
            <ul>
              {footerLinks.map(([label, href]) => (
                <li key={href}>
                  <Link href={href}>{label}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <section className="footer-contact" aria-labelledby="footer-contact-title">
            <h2 id="footer-contact-title">Get in touch</h2>
            <p className="footer-contact-intro">
              Have a question or feedback? Reach out through any of these channels.
            </p>
            <address>
              <a href="tel:6397571051">
                <Phone size={17} aria-hidden="true" />
                <span>6397571051</span>
              </a>
              <a href="mailto:ankityadav.connect@gmail.com">
                <Mail size={17} aria-hidden="true" />
                <span>ankityadav.connect@gmail.com</span>
              </a>
            </address>
            <div className="footer-socials" aria-label="Social media">
              <a
                href="https://www.linkedin.com/in/ankajonly/"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
              >
                <Linkedin size={19} aria-hidden="true" />
              </a>
              <a
                href="https://www.instagram.com/mlwithankit/"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
              >
                <Instagram size={19} aria-hidden="true" />
              </a>
              <a
                href="https://www.youtube.com/@mlwithankit"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
              >
                <Youtube size={19} aria-hidden="true" />
              </a>
              <a
                href="https://x.com/mlwithankit"
                target="_blank"
                rel="noreferrer"
                aria-label="X"
              >
                <XIcon size={19} aria-hidden="true" />
              </a>
            </div>
          </section>
        </div>

        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} {APP_NAME}. All rights reserved.</span>
          <a href="#top" className="footer-top-link">
            <ArrowUp size={15} aria-hidden="true" /> Back to top
          </a>
        </div>
      </div>
    </footer>
  );
}
