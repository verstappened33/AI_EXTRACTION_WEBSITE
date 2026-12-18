import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Prewise Request Manager",
  description: "AI-powered Request & Approval Management System",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
