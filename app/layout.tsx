import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "lenis/dist/lenis.css";
import "./globals.css";
import "./scene.css";

const description =
  "Software Engineer building evidence-grounded incident tooling, algorithm visualizations, and LeetCode practice intelligence.";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://piyush.dumpydon.workers.dev";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Piyush Agarwal — Software Engineer",
  description,
  applicationName: "Piyush Agarwal Portfolio",
  authors: [{ name: "Piyush Agarwal", url: "https://github.com/dumpydon" }],
  keywords: [
    "Piyush Agarwal",
    "Software Engineer",
    "TraceLens",
    "PathForge",
    "LeetVis",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "Piyush Agarwal — Software Engineer",
    description,
    type: "website",
    siteName: "Piyush Agarwal",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Piyush Agarwal — Software Engineer",
    description,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark light",
  themeColor: "#030303",
};

const themeScript = `
  (() => {
    let theme = 'dark';
    try { if (localStorage.getItem('pa-theme') === 'light') theme = 'light'; } catch {}
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#030303' : '#f6f7f9');
  })();
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <body>
        {children}
        <Script id="theme-init" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: themeScript }} />
      </body>
    </html>
  );
}
