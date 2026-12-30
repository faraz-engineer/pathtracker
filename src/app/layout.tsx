import type { Metadata } from "next";
import localFont from "next/font/local";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadTelegramSettings, loadUserReminders } from "@/features/reminders/queries";
import { Providers } from "@/components/shared/theme-provider";
import { AppShell } from "@/components/shared/app-shell";
import "./globals.css";

const geistSans = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-geist-sans",
  display: "swap",
  fallback: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
});

const geistMono = localFont({
  src: "../../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  weight: "100 900",
  style: "normal",
  variable: "--font-geist-mono",
  display: "swap",
  fallback: ["ui-monospace", "SFMono-Regular", "monospace"],
});

const instrumentSerif = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  title: {
    default: "PathTracker — Career & MTO Command Center",
    template: "%s · PathTracker",
  },
  description:
    "Private career-goal command center tracking BS Computer Science milestones, FFC plant apprenticeship logs, and IT MTO & international graduate targets.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.NODE_ENV === "development";
  const user = await getAuthenticatedUser();
  const [reminders, telegramSettings] = user
    ? await Promise.all([loadUserReminders(user.id), loadTelegramSettings(user.id)])
    : [[], { telegramChatId: "", telegramEnabled: false, isBotConfigured: false }];

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-canvas text-foreground min-h-screen font-sans antialiased"
      >
        <div className="pt-noise-overlay" aria-hidden="true" />
        <Providers>
          <AppShell
            isDev={isDev}
            userEmail={user?.email ?? null}
            reminders={reminders}
            telegramSettings={telegramSettings}
          >
            {children}
          </AppShell>
        </Providers>
      </body>
    </html>
  );
}
