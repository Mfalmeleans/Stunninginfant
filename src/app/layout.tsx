import type { Metadata } from "next";
import { Manrope, Syne } from "next/font/google";
import "./globals.css";
import InfantProvider from "@/components/infant/InfantProvider";

const syne = Syne({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-syne",
  display: "swap",
});

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  title: {
    default: "Stunning Infant — Digital Innovation Studio",
    template: "%s — Stunning Infant",
  },
  description:
    "Building digital experiences, empowering businesses, creating impact. Websites, custom software, digital transformation and business strategy by Macleans Serede.",
  openGraph: {
    title: "Stunning Infant — Digital Innovation Studio",
    description:
      "Building digital experiences, empowering businesses, creating impact.",
    type: "website",
    locale: "en_KE",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${syne.variable} ${manrope.variable}`}>
      <body>
        <InfantProvider enabled={Boolean(process.env.ANTHROPIC_API_KEY?.trim())}>
          {children}
        </InfantProvider>
      </body>
    </html>
  );
}
