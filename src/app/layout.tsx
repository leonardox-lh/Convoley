import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { AppBar } from "@/components/back-button";
import { IntroSplash } from "@/components/intro-splash";
import { env } from "@/lib/env";
import { ProfileButton } from "./profile-button";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_DESCRIPTION =
  "Encuentra convocatorias de vóley en Lima: inscríbete a partidos de tu club, paga con Yape o Plin y mira los equipos. Para clubes, organiza tus convocatorias en un solo link.";

export const metadata: Metadata = {
  // Absolute URLs for share previews and canonical links.
  metadataBase: env.APP_URL ? new URL(env.APP_URL) : undefined,
  title: "Convoley · Convocatorias de vóley en Lima",
  description: SITE_DESCRIPTION,
  applicationName: "Convoley",
  openGraph: {
    siteName: "Convoley",
    locale: "es_PE",
    type: "website",
    title: "Convoley · Convocatorias de vóley en Lima",
    description: SITE_DESCRIPTION,
  },
};

// Runs before paint so returning visitors never see the intro flash (key shared with IntroSplash).
// First-timers start downloading the intro's silhouette right away, so the player appears without a wait.
const INTRO_SEEN_SCRIPT = `try{if(localStorage.getItem("convoley:intro-seen"))document.documentElement.setAttribute("data-intro-seen","");else if(!matchMedia("(prefers-reduced-motion: reduce)").matches){var l=document.createElement("link");l.rel="preload";l.as="fetch";l.crossOrigin="anonymous";l.href="/intro/spike.webp";document.head.appendChild(l)}}catch(e){document.documentElement.setAttribute("data-intro-seen","")}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-PE"
      // In-page links ("Ver convocatorias") glide; Next turns it off for route changes.
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased motion-safe:scroll-smooth`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INTRO_SEEN_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense>
          <AppBar
            profile={
              <Suspense>
                <ProfileButton />
              </Suspense>
            }
          />
        </Suspense>
        {children}
        <IntroSplash />
      </body>
    </html>
  );
}
