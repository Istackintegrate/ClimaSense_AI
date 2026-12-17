import type { Metadata, Viewport } from "next";
import { Instrument_Serif } from "next/font/google";
import type { ReactNode } from "react";
import { SettingsProvider } from "../components/shell/Settings";
import { SiteFooter, SiteHeader } from "../components/shell/SiteHeader";
import "./globals.css";

// A serif for big numbers and headings; body text stays on the phone's own font, which covers Hausa letters (ɓ ɗ ƙ).
const serif = Instrument_Serif({ weight: "400", subsets: ["latin"], variable: "--font-serif-face", display: "swap" });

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
  themeColor: "#0a1330",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`dark ${serif.variable}`}>
      <body className="m-0 font-sans text-base leading-normal text-ink antialiased">
        <SettingsProvider>
          <SiteHeader />
          {children}
          <SiteFooter />
        </SettingsProvider>
        <noscript>
          <p className="m-5 rounded-xl bg-panel p-4">ClimaSense needs JavaScript turned on to load the weather.</p>
        </noscript>
      </body>
    </html>
  );
}
