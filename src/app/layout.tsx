import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Footer from "@/app/components/chrome/Footer";
import Header from "@/app/components/chrome/Header";
import MotionRoot from "@/app/components/motion/MotionRoot";
import { COPY } from "@/content/copy";
import { GITHUB_URL, LINKEDIN_URL, SITE_URL } from "@/content/site";
import { education, personalInfo } from "@/data";
import "./globals.css";

// One variable family: width does the work of a second font.
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: COPY.seo.title,
  description: COPY.seo.description,
  alternates: { canonical: "/" },
  authors: [{ name: personalInfo.name, url: SITE_URL }],
  openGraph: {
    type: "website",
    url: "/",
    siteName: personalInfo.name,
    title: COPY.seo.title,
    description: COPY.seo.description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: COPY.seo.title,
    description: COPY.seo.description,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eceeec" },
    { media: "(prefers-color-scheme: dark)", color: "#131416" },
  ],
  colorScheme: "light dark",
};

/**
 * Sets the theme before the first paint: the visitor's saved choice, else the
 * system's. The storage key is the one the earlier site used.
 */
const themeScript = `(function(){var t=null;try{t=localStorage.getItem("theme")}catch(e){}if(t!=="light"&&t!=="dark")t=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.setAttribute("data-theme",t)})()`;

/** Who this site is about, for search engines. Only facts shown on the page. */
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: personalInfo.name,
  jobTitle: personalInfo.title,
  url: SITE_URL,
  image: `${SITE_URL}/ishrat.png`,
  address: { "@type": "PostalAddress", addressLocality: "Dhaka", addressCountry: "BD" },
  alumniOf: { "@type": "CollegeOrUniversity", name: education[0].institution },
  sameAs: [GITHUB_URL, LINKEDIN_URL],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={archivo.variable} data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        {children}
        <Footer />
        <MotionRoot />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }}
        />
      </body>
    </html>
  );
}
