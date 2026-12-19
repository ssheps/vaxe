import "@fontsource-variable/manrope";
import "./globals.css";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import { LanguageProvider } from "../i18n/language";
import { cookieName, messages, parseLocale } from "../i18n/messages";

const vaxeRound = localFont({
  src: "./fonts/VaxeRound-ExtraBold.woff2",
  variable: "--font-vaxe",
  weight: "800",
  display: "swap",
  adjustFontFallback: false,
});

async function requestLocale() {
  return parseLocale((await cookies()).get(cookieName)?.value);
}

export async function generateMetadata() {
  const locale = await requestLocale();
  return { title: messages[locale].city + " · vaxe" };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await requestLocale();
  return (
    <html lang={locale}>
      <body className={vaxeRound.variable}>
        <LanguageProvider initial={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
