import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Tailor — AI Resume Invention Engine",
  description:
    "Transform your master resume into a hyper-targeted application with AI-powered bullet synthesis, confidence scoring, and Deedy PDF export.",
  metadataBase: new URL("http://localhost:3000"),
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
