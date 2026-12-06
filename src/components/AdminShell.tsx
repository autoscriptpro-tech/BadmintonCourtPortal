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
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";
import { logoutAdmin } from "@/actions/auth";

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, adminOnly: false },
  { href: "/admin/students", label: "Students & QR IDs", icon: Users, adminOnly: false },
  { href: "/admin/scanner", label: "QR In/Out Scanner", icon: QrCode, adminOnly: false },
  { href: "/admin/fees", label: "Fee Collection", icon: IndianRupee, adminOnly: false },
  { href: "/admin/defaulters", label: "Fee Defaulters", icon: AlertTriangle, adminOnly: false },
  { href: "/admin/tournaments", label: "Tournaments", icon: Trophy, adminOnly: false },
  { href: "/admin/settings", label: "Settings", icon: Settings, adminOnly: true },
];

export function AdminShell({
  adminName,
  adminEmail,
  adminRole = "ADMIN",
  children,
}: {
  adminName: string;
  adminEmail: string;
  adminRole?: "ADMIN" | "INCHARGE";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleNav = navItems.filter(
    (item) => !item.adminOnly || adminRole === "ADMIN"
  );

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#0b1f44] text-blue-100">
      <div>
        <div className="flex items-center gap-3 border-b border-blue-900/70 px-5 py-4">
          <img
            src="/logo.jpeg"
            alt="Mount Carmel Badminton"
            className="h-10 w-14 rounded-lg object-cover ring-1 ring-white/20"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">Mount Carmel</p>
            <p className="text-[11px] font-medium text-orange-400">
              Admin Console
            </p>
          </div>
        </div>

        <nav className="space-y-1 p-3">
          {visibleNav.map((item) => {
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
                    : "text-blue-200/80 hover:bg-blue-900/50 hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-white" : "text-blue-300/70"
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-blue-900/70 p-3">
        <Link
          href="/"
          className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-blue-200/80 hover:bg-blue-900/50 hover:text-white"
        >
          <span>Open Parent Portal</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>

        <div className="rounded-xl bg-[#12306b] px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-xs font-semibold text-white">
              {adminName}
            </p>
            <span className="shrink-0 rounded bg-orange-600 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
              {adminRole === "ADMIN" ? "Admin" : "Incharge"}
            </span>
          </div>
          <p className="truncate text-[11px] text-blue-200/80">{adminEmail}</p>
        </div>

        <form action={logoutAdmin}>
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-950/50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-transparent lg:flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 border-r border-blue-900/70 bg-[#0b1f44] lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Topbar */}
      <header className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-blue-900/70 bg-[#0b1f44] px-4 py-3 text-white lg:hidden">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.jpeg"
            alt="Mount Carmel Badminton"
            className="h-8 w-12 rounded-lg object-cover ring-1 ring-white/20"
          />
          <span className="text-sm font-bold text-white">
            Mount Carmel Admin
          </span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-blue-800 p-2 text-blue-200"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0b1f44]/70"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-64 bg-[#0b1f44] shadow-xl">
            {navContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-4 pb-24 sm:p-6 sm:pb-8 lg:p-8">
        {children}
      </main>

      {/* Mobile Bottom Quick-Nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 flex border-t border-blue-900/70 bg-[#0b1f44]/95 px-2 py-1.5 backdrop-blur lg:hidden">
        {visibleNav.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-semibold transition ${
                active ? "text-orange-400" : "text-blue-200/70"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
