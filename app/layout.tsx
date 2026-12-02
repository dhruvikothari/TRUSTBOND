import type { Metadata } from "next";
import type { ReactNode } from "react";
import { IBM_Plex_Sans, Newsreader } from "next/font/google";
import "./globals.css";
import { Providers } from "../components/providers";
import { Header, Footer } from "../components/app-shell";
const uiFont = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-ui" });
const displayFont = Newsreader({ subsets: ["latin"], variable: "--font-display" });
export const metadata: Metadata = {
  title: "TrustBond — Accountable work",
  description:
    "Testnet escrow, provider bonds, and transparent dispute review for accountable service work.",
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${uiFont.variable} ${displayFont.variable}`}>
      <body>
        <a className="sr-only focus:not-sr-only" href="#main-content">
          Skip to content
        </a>
        <Providers>
          <Header />
          <main id="main-content">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
