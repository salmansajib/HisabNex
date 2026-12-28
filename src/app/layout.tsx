import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";

import { OfflineBanner } from "@/components/pwa/offline-banner";
import { PwaSetup } from "@/components/pwa/pwa-setup";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { MOVE_REPLACED_THEMES } from "@/lib/themes";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Backs up the sans font for the ৳ sign and Bangla text, which it has no glyphs for.
// Not preloaded: the file is large and only fetched once such a character is on screen.
const bangla = Anek_Bangla({
  variable: "--font-bangla",
  preload: false,
  adjustFontFallback: false,
});

const mono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "HisabNex", template: "%s · HisabNex" },
  description: "Credit ledger and expense tracker",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f3f5" },
    { media: "(prefers-color-scheme: dark)", color: "#07090b" },
  ],
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${sans.variable} ${bangla.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <script dangerouslySetInnerHTML={{ __html: MOVE_REPLACED_THEMES }} />
        <ThemeProvider>
          {children}
          <OfflineBanner />
          <Toaster position="top-center" />
        </ThemeProvider>
        <PwaSetup />
      </body>
    </html>
  );
}
