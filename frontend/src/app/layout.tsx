import type { Metadata } from "next";
import { Playfair_Display, Poppins, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";
import { PressTransitionProvider } from "@/components/landing/PressLoader";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["normal", "italic"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const splineMono = Spline_Sans_Mono({
  variable: "--font-spline-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "Flivix — Editorial Press Studio for Educational Ebooks",
  description:
    "Turn raw lecture decks, research notes, and technical scripts into structured, interactive, themeable multi-page educational ebooks with human-in-the-loop editorial control.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${poppins.variable} ${splineMono.variable} scroll-smooth`}
    >
      <body className="min-h-screen bg-[#FBF9F4] text-[#1B1C19] font-sans antialiased selection:bg-[#93000B] selection:text-white">
        <PressTransitionProvider>{children}</PressTransitionProvider>
      </body>
    </html>
  );
}
