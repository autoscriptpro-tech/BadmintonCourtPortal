import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_ACADEMY_NAME || "Mount Carmel Badminton Academy",
  description:
    "Badminton Court Management System — Parent Portal, QR Attendance & Tournaments",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="relative min-h-screen bg-zinc-950 font-sans antialiased">
        {/* Full-Screen Background Logo */}
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden bg-zinc-950"
        >
          <img
            src="/logo.png"
            alt=""
            className="h-full w-full select-none object-cover opacity-30"
          />
        </div>
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
