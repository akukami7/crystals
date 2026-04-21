import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

export const metadata: Metadata = {
  title: "Crystals — AI code editor",
  description:
    "Crystals is an AI-powered, Cursor-like code editor with a virtual file system, Monaco editor, and streaming OpenAI chat.",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}): JSX.Element {
  return (
    <html lang="en" className="dark">
      <body className="h-full bg-background text-foreground">{children}</body>
    </html>
  );
}
