import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { ReduxProvider } from "@/redux";
import { Toaster } from "@/components/ui/sonner";
import { TrackingProvider } from "@/components/tracking/TrackingProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Shopora | Hybrid Multi-Vendor E-Commerce Platform",
  description:
    "Shopora is Bangladesh's premier hybrid multi-vendor online marketplace. Discover thousands of high-quality products from top brands and certified sellers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-full flex flex-col bg-white text-slate-900">
        <ReduxProvider>
          <AuthProvider>
            <CartProvider>
              <TrackingProvider />
              {children}
              <Toaster position="top-right" richColors closeButton />
            </CartProvider>
          </AuthProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}
