import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import ThemeProvider from "@/components/ThemeProvider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Logistify",
    template: "%s | Logistify",
  },
  description: "Intelligent AI-powered freight routing and logistics platform",
  openGraph: {
    title: "Logistify",
    description: "AI-powered freight routing — compare air & rail quotes instantly.",
    url: "https://logistify.ai",
    siteName: "Logistify",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Logistify",
    description: "AI-powered freight routing — compare air & rail quotes instantly.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} antialiased`}
    >
      <body className="gradient-page">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
