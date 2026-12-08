import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Card Choice Study",
  description: "Online card choice decision-making study.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
