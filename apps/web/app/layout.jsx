import { Inter, Outfit } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ReduxProvider } from "@/components/providers/ReduxProvider";
import BottomNav from "@/components/layout/BottomNav";
import { ScrollNavProvider } from "@/components/layout/ScrollNavProvider";
import AnalyticsTracker from "@/components/analytics/AnalyticsTracker";
import { Suspense } from "react";
import FloatingPlayground from "@/components/interactive-code/FloatingPlayground";
import GoogleAnalyticsPageView from "@/components/analytics/GoogleAnalyticsPageView";
import AuthSessionProvider from "@/components/auth/AuthSessionProvider";
import AuthBridge from "@/components/auth/AuthBridge";
import { AuthPromptProvider } from "@/components/auth/AuthPromptProvider";
import AdSenseProvider from "@/components/ads/AdSenseProvider";
import MonetizationProvider from "@/components/ads/MonetizationProvider";
import { getRuntimeMonetizationConfig } from "@/lib/ads/runtimeConfig";
import { getSiteSetting } from "@/lib/publicContent";
import { SiteBrandingProvider } from "@/components/providers/SiteBrandingProvider";
import NavigationProgressProvider from "@/components/providers/NavigationProgressProvider";
import PwaInstall from "@/components/pwa/PwaInstall";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const baseMetadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://asif.to"),
  title: {
    default:
      "asif.to — Step-by-Step Web & Full-Stack Coding Courses & Tutorials",
    template: "%s | asif.to Tutorials",
  },
  description:
    "Learn and revise React.js, Next.js, Express.js, Node.js, MongoDB & TypeScript on asif.to. Mobile-first step-by-step coding tutorials, instant syntax cheatsheets, flashcards, and practice quizzes.",
  keywords: [
    "asif.to",
    "asif.to tutorials",
    "Next.js",
    "React.js",
    "Express.js",
    "Node.js",
    "MongoDB",
    "Mongoose",
    "JavaScript",
    "TypeScript",
    "Coding Tutorials",
    "Revision Flashcards",
  ],
  authors: [{ name: "Asif", url: "/author/asif" }],
  icons: {
    icon: "/logo.png",
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "asif.to", statusBarStyle: "default" },
  openGraph: {
    title: "asif.to — Mobile-First Coding Tutorials & Revision",
    description:
      "Learn and revise coding concepts step-by-step on asif.to with flashcards, code snippets, and quizzes.",
    siteName: "asif.to Tutorials",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export async function generateMetadata() {
  const branding = await getSiteSetting("public");
  if (!branding) return baseMetadata;
  return {
    ...baseMetadata,
    title: { ...baseMetadata.title, default: branding.title ? `${branding.title}${branding.tagline ? ` — ${branding.tagline}` : ""}` : baseMetadata.title.default },
    description: branding.description || baseMetadata.description,
    icons: {
      ...baseMetadata.icons,
      icon: branding.faviconUrl || branding.logoUrl || "/logo.png",
    },
    openGraph: { ...baseMetadata.openGraph, title: branding.title || baseMetadata.openGraph.title, description: branding.description || baseMetadata.openGraph.description, siteName: branding.title || baseMetadata.openGraph.siteName, ...(branding.logoUrl ? { images: [branding.logoUrl] } : {}) },
  };
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default async function RootLayout({ children, modal }) {
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const monetizationConfig = await getRuntimeMonetizationConfig();
  const branding = await getSiteSetting("public");

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${outfit.variable} antialiased selection:bg-blue-500 selection:text-white bg-zinc-50 dark:bg-zinc-950 text-foreground`}
      >
        <MonetizationProvider config={monetizationConfig}>
          <AdSenseProvider />
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <AuthSessionProvider>
              <ReduxProvider>
                <AuthBridge>
                  <AuthPromptProvider>
                    <ScrollNavProvider>
                      <NavigationProgressProvider />
                      <Suspense fallback={null}>
                        <AnalyticsTracker />
                      </Suspense>
                      {gaMeasurementId && (
                        <>
                          <Script
                            src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
                            strategy="afterInteractive"
                          />
                          <Script
                            id="google-analytics"
                            strategy="afterInteractive"
                          >
                            {`
                      if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.endsWith('.local')) {
                        window['ga-disable-${gaMeasurementId}'] = true;
                      }
                      // Keep automated traffic out of GA4: headless/webdriver browsers,
                      // bot user agents, and direct hits on auth pages with no on-site referrer.
                      (function () {
                        var ua = navigator.userAgent || '';
                        var isBot = navigator.webdriver === true ||
                          /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|phantom|puppeteer|playwright|selenium|python|curl|wget|axios|node-fetch|go-http|java\\//i.test(ua);
                        var isAuthPath = /^\\/(login|signup)(\\/|$)/.test(window.location.pathname);
                        var sameOriginRef = false;
                        try { sameOriginRef = !!document.referrer && new URL(document.referrer).origin === window.location.origin; } catch (e) {}
                        if (isBot || (isAuthPath && !sameOriginRef)) {
                          window['ga-disable-${gaMeasurementId}'] = true;
                        }
                      })();
                      window.dataLayer = window.dataLayer || [];
                      function gtag(){dataLayer.push(arguments);}
                      window.gtag = gtag;
                      gtag('js', new Date());
                      if (!window['ga-disable-${gaMeasurementId}']) {
                        gtag('config', '${gaMeasurementId}');
                      }
                    `}
                          </Script>
                          <Suspense fallback={null}>
                            <GoogleAnalyticsPageView />
                          </Suspense>
                        </>
                      )}
                      <SiteBrandingProvider value={branding}>{children}</SiteBrandingProvider>
                      {modal}
                      <FloatingPlayground />
                      <BottomNav />
                      <PwaInstall />
                    </ScrollNavProvider>
                  </AuthPromptProvider>
                </AuthBridge>
              </ReduxProvider>
            </AuthSessionProvider>
          </ThemeProvider>
        </MonetizationProvider>
      </body>
    </html>
  );
}
