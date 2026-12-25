import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aduanipa: name that dish",
  description: "Take a photo of a dish, find out what it is and where to eat it nearby.",
};

export const viewport: Viewport = { themeColor: "#ffc02e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="antialiased">
      <body className="flex min-h-dvh flex-col font-sans text-base">{children}</body>
    </html>
  );
}
