import type { Metadata, Viewport } from "next";
import { DM_Sans, Manrope } from "next/font/google";
import type { ReactNode } from "react";
import { SettingsProvider } from "../components/shell/Settings";
import { VisitBeacon } from "../components/shell/VisitBeacon";
import { SiteFooter, SiteHeader } from "../components/shell/SiteHeader";
import "./globals.css";

// Bold geometric headings and a friendly body face. "latin-ext" carries the Hausa letters ɓ ɗ ƙ ƴ.
const display = Manrope({ weight: ["700", "800"], subsets: ["latin", "latin-ext"], variable: "--font-display-face", display: "swap" });
const body = DM_Sans({ weight: ["400", "500", "700"], subsets: ["latin", "latin-ext"], variable: "--font-body-face", display: "swap" });

export const metadata: Metadata = {
  title: { default: "ClimaSense: climate, farm and health intelligence", template: "%s | ClimaSense" },
  description: "Live weather, Harmattan dust and heat alerts, farm and health advice in Hausa and English, and open climate data for Northern Nigeria.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "ClimaSense", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1846c4",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="m-0 pb-[calc(5rem+env(safe-area-inset-bottom))] font-sans text-base leading-normal text-ink antialiased md:pb-0">
        <SettingsProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
          <VisitBeacon />
        </SettingsProvider>
        <noscript>
          <p className="m-5 rounded-xl bg-panel p-4">ClimaSense needs JavaScript turned on to load the weather.</p>
        </noscript>
      </body>
    </html>
  );
}
