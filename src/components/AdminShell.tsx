"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  QrCode,
  IndianRupee,
  AlertTriangle,
  Trophy,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { logoutAdmin } from "@/actions/auth";

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/students", label: "Students & QR IDs", icon: Users },
  { href: "/admin/scanner", label: "QR In/Out Scanner", icon: QrCode },
  { href: "/admin/fees", label: "Fee Collection", icon: IndianRupee },
  { href: "/admin/defaulters", label: "Fee Defaulters", icon: AlertTriangle },
  { href: "/admin/tournaments", label: "Tournaments", icon: Trophy },
];

export function AdminShell({
  adminName,
  adminEmail,
  children,
}: {
  adminName: string;
  adminEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-zinc-950 text-zinc-100">
      <div>
        <div className="flex items-center gap-3 border-b border-zinc-800 px-5 py-4">
          <img
            src="/logo.png"
            alt="Mount Carmel Badminton"
            className="h-10 w-auto object-contain"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">Mount Carmel</p>
            <p className="text-[11px] font-medium text-orange-400">
              Admin Console
            </p>
          </div>
        </div>

        <nav className="space-y-1 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-orange-600 text-white shadow-sm"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-white" : "text-zinc-500"
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-zinc-800 p-3">
        <Link
          href="/"
          className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-900 hover:text-white"
        >
          <span>Open Parent Portal</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <div className="rounded-xl bg-zinc-900 px-3.5 py-2.5">
          <p className="truncate text-xs font-semibold text-white">
            {adminName}
          </p>
          <p className="truncate text-[11px] text-zinc-400">{adminEmail}</p>
        </div>

        <form action={logoutAdmin}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-rose-400 transition hover:bg-rose-950/50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/80 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-zinc-800 bg-zinc-950 lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Topbar */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt="Mount Carmel Badminton"
            className="h-8 w-auto object-contain"
          />
          <span className="text-sm font-bold text-white">
            Mount Carmel Admin
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-zinc-700 p-2 text-zinc-300"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-zinc-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-64 bg-zinc-950 shadow-xl">
            {navContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
