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

export const metadata: Metadata = {
  title: "RAZANCE Tracker — Powered by Raizian.in",
  description:
    "Every rupee accounted for. Zero noise. Minimalist monochrome personal money & expense tracker. Powered by Raizian.in.",
  applicationName: "RAZANCE Tracker",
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
  themeColor: "#FAFAFA",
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
