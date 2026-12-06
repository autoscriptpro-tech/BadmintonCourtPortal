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
      <body className="relative min-h-screen bg-[#0b1f44] font-sans text-slate-900 antialiased">
        {/* Royal Blue Theme Centered Logo Background */}
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 z-0 flex items-center justify-center overflow-hidden p-8"
        >
          <img
            src="/logo.jpeg"
            alt=""
            className="max-h-[70vh] max-w-[70vw] select-none rounded-3xl object-contain opacity-[0.15]"
          />
        </div>
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}
