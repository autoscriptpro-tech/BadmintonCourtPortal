"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Users, Trophy, MessageCircle, Shield } from "lucide-react";

export function ParentHeader({
  academyName,
  whatsappUrl,
  insideCourtCount,
}: {
  academyName: string;
  whatsappUrl: string;
  insideCourtCount?: number;
}) {
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "Student Lookup", icon: Search },
    {
      href: "/court",
      label:
        insideCourtCount !== undefined
          ? `Live Court (${insideCourtCount})`
          : "Live Court",
      icon: Users,
    },
    { href: "/tournaments", label: "Tournaments", icon: Trophy },
  ];

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-30 border-b border-blue-900/70 bg-[#0b1f44]/95 text-white backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/logo.jpeg"
            alt={academyName}
            className="h-10 w-14 rounded-lg object-cover ring-1 ring-white/15"
          />
          <div>
            <span className="block text-sm font-bold text-white sm:text-base">
              {academyName}
            </span>
            <span className="block text-xs font-medium text-orange-400">
              Parent Portal
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1.5 md:flex">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  active
                    ? "bg-orange-600 text-white"
                    : "text-blue-100/80 hover:bg-blue-900/60 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>

          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 rounded-xl border border-blue-800 bg-[#12306b] px-3 py-2 text-xs font-semibold text-blue-100 transition hover:border-orange-500 hover:text-white"
          >
            <Shield className="h-4 w-4 text-orange-400" />
            Admin
          </Link>
        </div>
      </div>

      {/* Mobile Nav Bar */}
      <nav className="flex border-t border-blue-900/70 bg-[#0b1f44] px-2 py-1.5 md:hidden">
        {navLinks.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                active ? "bg-orange-600 text-white" : "text-zinc-400"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
