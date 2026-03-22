import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Collective Content Engine",
  description: "Proactive and reactive content planning",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
