import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lowkey Loot | Gaming deals near you",
  description:
    "Find mock gaming clearance deals and share your in-store finds by ZIP code.",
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
