import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuroraBg, ScrollProgress } from "@/components/ui/aurora";
import { SeasonFx } from "@/components/ui/newyear";
import { Analytics } from "@vercel/analytics/next";

const title = "Streameriai.Lt – Lietuvos streameriai: gyvos transliacijos, klipai ir reitingas";
const description = "Kas dabar transliuoja Lietuvoje? Gyvos Twitch, Kick ir YouTube transliacijos, populiariausi savaitės klipai ir TOP lietuvių streamerių reitingas.";

const SITE_URL = "https://streameriai.lt";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: title, template: "%s" },
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, url: "/", locale: "lt_LT", type: "website", siteName: "Streameriai.Lt" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#0B0F17" };

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: "Streameriai.Lt", alternateName: ["Streameriai", "streameriai.lt"], url: SITE_URL, inLanguage: "lt", description },
    { "@type": "Organization", name: "Streameriai.Lt", url: SITE_URL, logo: `${SITE_URL}/logo.png` },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="lt">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Lilita+One&display=swap" />
      </head>
      <body className="antialiased selection:bg-indigo-500 selection:text-white font-sans">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <AuroraBg />
        <SeasonFx />
        <ScrollProgress />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
