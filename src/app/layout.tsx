import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mini Trello",
  description: "A mini Trello app built to practice Next.js, TypeScript, and MongoDB.",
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
