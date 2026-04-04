import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://qxoo.in"),
  applicationName: "Qxoo",
  title: {
    default: "Qxoo URL Shortener",
    template: "%s | Qxoo",
  },
  description: "Create short, secure, and trackable links with Qxoo. URL shortener with analytics, custom codes, and API access.",
  keywords: ["url shortener", "link shortener", "short url", "custom short links", "link analytics", "qxoo"],
  openGraph: {
    type: "website",
    siteName: "Qxoo",
    title: "Qxoo URL Shortener",
    description: "Create short, secure, and trackable links with analytics and API access.",
    url: "https://qxoo.in",
  },
  twitter: {
    card: "summary_large_image",
    title: "Qxoo URL Shortener",
    description: "Create short, secure, and trackable links with analytics and API access.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
