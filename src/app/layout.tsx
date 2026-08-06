import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Prototipe LMS",
  description: "Prototipe frontend untuk assessment — alur learner ujung ke ujung.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
