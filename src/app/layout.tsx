import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Plus_Jakarta_Sans } from "next/font/google";
import localFont from "next/font/local";

import { PwaSetup } from "@/components/pwa/pwa-setup";
import { Toaster } from "@/components/ui/sonner";
import { CATCH_INSTALL_OFFER } from "@/lib/install-script";
import { APPLY_SAVED_THEME } from "@/lib/themes";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

// Only the ৳ sign, cut out of Anek Bangla (SIL Open Font License). It is on every page, and
// without this 1 KB file each one would fetch the whole Bangla font (150 KB) for it.
const taka = localFont({
  variable: "--font-taka",
  src: "./fonts/taka-sign.woff2",
  weight: "100 800",
  declarations: [{ prop: "unicode-range", value: "U+09F3" }],
  adjustFontFallback: false,
});

// Backs up the sans font for Bangla text, which it has no glyphs for.
// Not preloaded: the file is large and only fetched once such a character is on screen.
const bangla = Anek_Bangla({
  variable: "--font-bangla",
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: { default: "HisabNex", template: "%s · HisabNex" },
  description: "Credit ledger and expense tracker",
};

export const viewport: Viewport = {
  // No themeColor: APPLY_SAVED_THEME sets it, because it depends on the saved theme.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // APPLY_SAVED_THEME adds data-theme before React starts.
      suppressHydrationWarning
      className={`dark ${sans.variable} ${taka.variable} ${bangla.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <script dangerouslySetInnerHTML={{ __html: APPLY_SAVED_THEME }} />
        <script dangerouslySetInnerHTML={{ __html: CATCH_INSTALL_OFFER }} />
        {children}
        <Toaster position="top-center" />
        <PwaSetup />
      </body>
    </html>
  );
}
