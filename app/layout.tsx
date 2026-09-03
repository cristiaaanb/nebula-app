import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import Footer from "@/components/Footer";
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
  title: "Nebula",
  description: "Il tuo universo di studio potenziato dall'IA",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="it"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* Script del banner cookie Iubenda */}
        <Script 
          src="https://embeds.iubenda.com/widgets/2b96cfd3-6a21-48f9-b89f-f1adb9cee597.js" 
          strategy="afterInteractive" 
        />
      </head>
      {/* Ho aggiunto un background scuro base per il tema spaziale */}
      <body className="min-h-full flex flex-col bg-slate-950 text-slate-200">
        
        {/* Il main usa flex-grow per spingere il footer sempre in basso */}
        <main className="flex-grow">
          {children}
        </main>

        {/* Il nostro footer legale */}
        <Footer />
        
      </body>
    </html>
  );
}