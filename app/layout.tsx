import type { Metadata } from "next";
import { Outfit, Geist_Mono } from "next/font/google";
import "./globals.css";

// Geometric display sans for the Aldervale brand voice.
const outfit = Outfit({
  variable: "--font-estate",
  subsets: ["latin"],
  display: "swap",
});

// Mono for the stat counters and status labels.
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aldervale — a 3D real estate landing concept",
  description:
    "A cinematic landing page for a fictional real-estate developer: a procedural Three.js night city with buildings, trees and traffic, choreographed with GSAP scroll animation. A concept study by Ojja.",
  authors: [{ name: "Ojja", url: "https://www.ojja.dev" }],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${outfit.variable} ${geistMono.variable}`}>{children}</body>
    </html>
  );
}
