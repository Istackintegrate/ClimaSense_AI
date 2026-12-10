import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClimaSense",
  description: "Live weather, heat and Harmattan dust alerts, and daily decisions for Northern Nigeria, in English and Hausa.",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "ClimaSense", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1b4e8c",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="m-0 bg-paper font-sans text-base leading-normal text-ink antialiased">
        {children}
        <noscript>
          <p className="m-5 rounded-xl bg-panel p-4">ClimaSense needs JavaScript turned on to load the weather.</p>
        </noscript>
      </body>
    </html>
  );
}
