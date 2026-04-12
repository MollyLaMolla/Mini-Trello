import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://mini-trello-rouge.vercel.app"),
  title: {
    default: "Mini Trello | Collaborative Task Board",
    template: "%s | Mini Trello",
  },
  description:
    "Mini Trello is a collaborative task board with shared projects, drag-and-drop cards, invite flow, activity tracking, and realtime sync.",
  applicationName: "Mini Trello",
  keywords: [
    "Mini Trello",
    "Trello clone",
    "task board",
    "project management",
    "Next.js app",
    "MongoDB Atlas",
    "Prisma",
    "Socket.IO",
  ],
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/mini-trello-mark.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.svg",
    apple: "/apple-touch-icon.svg",
  },
  openGraph: {
    title: "Mini Trello | Collaborative Task Board",
    description:
      "Manage boards, collaborate with invites, move tasks with drag and drop, and keep work in sync with lightweight realtime updates.",
    url: "https://mini-trello-rouge.vercel.app",
    siteName: "Mini Trello",
    type: "website",
    images: [
      {
        url: "/mini-trello-rouge.vercel.app_.png",
        width: 1366,
        height: 768,
        alt: "Mini Trello application preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mini Trello | Collaborative Task Board",
    description:
      "A Trello-inspired productivity app with shared boards, invites, archive flow, and lightweight realtime sync.",
    images: ["/mini-trello-rouge.vercel.app_.png"],
  },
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
