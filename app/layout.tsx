import type { Metadata } from "next";
import { Archivo, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./theme.css";
import Reveal from "@/components/Reveal";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getLocale } from "@/lib/getLocale";
import Consentement from "@/components/Consentement";
import { SITE_URL, jsonLd } from "@/lib/seo";
import { CONTACT, SOCIAL } from "@/lib/social";

// Polices auto-hébergées par Next (aucune requête vers Google au runtime).
const archivo = Archivo({
  variable: "--font-antonio",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "600", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const verification = process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION;
  return {
    metadataBase: new URL(SITE_URL),
    title: locale === "en" ? "Reeby Auto · Exceptional vehicles in Montreal" : "Reeby Auto · Véhicules d'exception à Montréal",
    description:
      locale === "en"
        ? "Sports, luxury and collector cars in Greater Montreal. Reeby Auto helps you buy and sell your vehicle."
        : "Voitures sport, de luxe et de collection dans la grande région de Montréal. Reeby Auto vous accompagne pour acheter et vendre votre véhicule.",
    ...(verification && { verification: { google: verification } }),
  };
}

const ORGANISATION = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Reeby Auto",
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  telephone: "+1-438-526-4388",
  email: CONTACT.courriel,
  areaServed: "Greater Montreal",
  sameAs: [SOCIAL.instagram, SOCIAL.facebook],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body
        className={`${archivo.variable} ${manrope.variable} ${jetbrainsMono.variable}`}
      >
        <Header locale={locale} />
        <main>{children}</main>
        <Reveal />
        <Consentement locale={locale} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ORGANISATION) }} />
        <Footer locale={locale} />
      </body>
    </html>
  );
}
