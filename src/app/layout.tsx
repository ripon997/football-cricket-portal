import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteDescription =
  "Browse upcoming football and cricket fixtures in Dhaka: dates, kick-off times, venues and tournaments, all in Asia/Dhaka time.";

export const metadata: Metadata = {
  title: {
    default: "Matchday Dhaka — Football & Cricket Schedule",
    template: "%s | Matchday Dhaka",
  },
  description: siteDescription,
  applicationName: "Matchday Dhaka",
  openGraph: {
    title: "Matchday Dhaka — Football & Cricket Schedule",
    description: siteDescription,
    siteName: "Matchday Dhaka",
    locale: "en_US",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f8fb" },
    { media: "(prefers-color-scheme: dark)", color: "#080d18" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-background font-sans text-foreground">
        <ThemeProvider>
          {children}
          {/* Mounted at the root so a toast survives navigation between
              layouts (e.g. "Signed out" after the admin shell unmounts). */}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
