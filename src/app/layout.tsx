import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "ARISE",
  description: "Your real-world evolution system.",
  applicationName: "ARISE",
  manifest: "/manifest.webmanifest"
};
export const viewport: Viewport = { themeColor: "#080b12", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
