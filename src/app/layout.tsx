import type { Metadata } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/shared/theme-provider";
import { AppHeader } from "@/components/shared/app-header";
import "./globals.css";

const plusJakartaSans = localFont({
  src: "../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-plus-jakarta",
  display: "swap",
});

const fraunces = localFont({
  src: "../../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-fraunces",
  display: "swap",
});

const jetbrainsMono = localFont({
  src: "../../node_modules/@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2",
  weight: "100 800",
  style: "normal",
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "PathTracker — Career & MTO Readiness Command Center",
    template: "%s · PathTracker",
  },
  description:
    "Private career-goal command center tracking BS Computer Science milestones, FFC plant apprenticeship logs, and IT MTO & international graduate targets.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.NODE_ENV === "development";

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${fraunces.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-canvas text-foreground min-h-screen font-sans antialiased">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <AppHeader isDev={isDev} />
            <main className="flex-1">{children}</main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
