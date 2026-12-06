import React from "react";
import type { Metadata } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import "../../public/analytics/consent.css";
import { siteUrl } from "@/content/site";
import PostHogProvider from "@/components/PostHogProvider";

// Self-hosted (not next/font/google): avoids a runtime Google Fonts CSS fetch
// at build time, which was unreliable in this build environment. Files are
// the real Barlow Condensed / JetBrains Mono / Inter latin woff2 subsets.
const headline = localFont({
  src: [
    { path: "../fonts/barlow-condensed-600.woff2", weight: "600", style: "normal" },
    { path: "../fonts/barlow-condensed-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-headline",
  display: "swap",
});

const mono = localFont({
  src: [
    { path: "../fonts/jetbrains-mono-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/jetbrains-mono-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/jetbrains-mono-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-mono",
  display: "swap",
});

const body = localFont({
  src: [
    { path: "../fonts/inter-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/inter-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/inter-600.woff2", weight: "600", style: "normal" },
    { path: "../fonts/inter-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
});

const buildSha = process.env.VERCEL_GIT_COMMIT_SHA ?? "dev";

const resetScrollOnReload = `
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const [navigation] = performance.getEntriesByType('navigation');
  if (navigation?.type === 'reload') {
    // Clear the fragment before the browser can scroll to its target.
    if (location.hash) {
      history.replaceState(history.state, '', location.pathname + location.search);
    }
    window.addEventListener('pageshow', (event) => {
      if (!event.persisted) window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }, { once: true });
  }
`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Soham Kundu — Computer Vision & Robotics",
  description:
    "Soham Kundu — Computer Engineering + Computer Science @ UW–Madison. Computer vision and robotics: SLAM, sensor fusion, and autonomous systems.",
  keywords: ["Robotics", "Computer Vision", "Autonomous Systems", "SLAM", "UW-Madison", "Soham Kundu"],
  authors: [{ name: "Soham Kundu" }],
  creator: "Soham Kundu",
  icons: {
    icon: "/assets/sohamheadshot.jpeg",
    shortcut: "/assets/sohamheadshot.jpeg",
    apple: "/assets/sohamheadshot.jpeg",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    title: "Soham Kundu — Computer Vision & Robotics",
    description: "Computer vision and robotics: SLAM, sensor fusion, and autonomous systems.",
    siteName: "Soham Kundu",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Soham Kundu" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Soham Kundu — Computer Vision & Robotics",
    description: "Computer vision and robotics: SLAM, sensor fusion, and autonomous systems.",
    images: ["/opengraph-image"],
  },
  robots: { index: true, follow: true },
  other: {
    "build-sha": buildSha,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${headline.variable} ${mono.variable} ${body.variable}`}>
      <body className="antialiased bg-[var(--bg)] text-[var(--text)]">
        <script dangerouslySetInnerHTML={{ __html: resetScrollOnReload }} />
        <div className="grain-overlay" aria-hidden="true" />
        <div className="vignette-overlay" aria-hidden="true" />
        <PostHogProvider />
        {children}
        <Script src="/analytics/clarity.js" strategy="lazyOnload" />
      </body>
    </html>
  );
}
