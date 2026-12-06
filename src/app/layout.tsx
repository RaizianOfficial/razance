import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://razance.raizian.in";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "RAZANCE Tracker — Powered by Raizian.in",
    template: "%s | RAZANCE Tracker",
  },
  description:
    "Every rupee accounted for. Zero noise. Monthly isolated personal money & expense tracker in INR (₹) with CSV/JSON migration and real-time analytics. Powered by Raizian.in.",
  applicationName: "RAZANCE Tracker",
  keywords: [
    "RAZANCE Tracker",
    "expense tracker",
    "personal finance India",
    "INR budget tracker",
    "money manager",
    "Raizian",
    "monthly expense tracker",
  ],
  authors: [{ name: "Raizian.in", url: "https://raizian.in" }],
  creator: "Raizian.in",
  publisher: "Raizian.in",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "RAZANCE Tracker",
    title: "RAZANCE Tracker — Every rupee accounted for. Zero noise.",
    description:
      "Monthly isolated expense tracking, instant CSV & JSON migration, and real-time analytics in INR (₹). Powered by Raizian.in.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "RAZANCE Tracker — Every rupee accounted for. Zero noise.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "RAZANCE Tracker — Every rupee accounted for. Zero noise.",
    description:
      "Monthly isolated expense tracking, instant CSV & JSON migration, and real-time analytics in INR (₹).",
    images: ["/opengraph-image"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "RAZANCE",
  },
  icons: {
    icon: [
      { url: "/logo-svgs/expense-tracker-logo.svg", type: "image/svg+xml" },
      { url: "/logo-svgs/expense-tracker-logo-preview.png", type: "image/png" },
    ],
    apple: [{ url: "/logo-svgs/expense-tracker-logo-preview.png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FDE6A5",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} h-full`}>
      <body className="min-h-full bg-[#FAFAFA] text-[#0A0A0A] flex flex-col">
        <ServiceWorkerRegister />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
