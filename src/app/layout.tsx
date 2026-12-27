import { APP_NAME } from "@/lib/constants";
import { getAppOrigin } from "@/config/env";
import type { Metadata } from "next";
import { GeistSans as geist } from "geist/font/sans";
import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { SmoothScrollProvider } from "@/components/layout/SmoothScrollProvider";
import "lenis/dist/lenis.css";
import "../../frontend/styles/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getAppOrigin()),
  title: { default: APP_NAME, template: `%s | ${APP_NAME}` },
  description:
    "Practice aptitude, reasoning and programming questions, prepare for interviews and take timed online tests.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={geist.className} data-theme="dark">
      <body id="top">
        <a href="#main" className="skip">
          Skip to content
        </a>
        <noscript>
          <style>
            {
              ".hamburger,.question .no-print,.question button,.no-script-hide {display:none!important} .nav-bar{display:block!important} .nav-bar button{display:none!important}"
            }
          </style>
        </noscript>
        <SmoothScrollProvider>
          <Navbar />
          <main id="main" tabIndex={-1} className="wrap">
            {children}
          </main>
          <Footer />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
