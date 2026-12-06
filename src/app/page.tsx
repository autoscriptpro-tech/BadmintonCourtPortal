import Link from "next/link";
import { Trophy, Users, MessageCircle, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAcademyWhatsAppUrl, getStartOfDay } from "@/lib/utils";
import { ParentPortalLookup } from "@/components/ParentPortalLookup";
import { ParentHeader } from "@/components/ParentHeader";

export const dynamic = "force-dynamic";

export default async function ParentPortalPage() {
  const academyName =
    process.env.NEXT_PUBLIC_ACADEMY_NAME || "Mount Carmel Badminton Academy";
  const whatsappUrl = getAcademyWhatsAppUrl();
  const startOfToday = getStartOfDay(new Date());

  const [tournamentsCount, insideCourtLogs] = await Promise.all([
    prisma.tournament.count(),
    prisma.attendanceLog.findMany({
      where: {
        scannedAt: { gte: startOfToday },
        scanStatus: "SUCCESS",
        checkOutAt: null,
      },
      select: { studentId: true },
      distinct: ["studentId"],
    }),
  ]);

  const insideCourtCount = insideCourtLogs.length;

  return (
    <div className="min-h-screen bg-transparent">
      <ParentHeader
        academyName={academyName}
        whatsappUrl={whatsappUrl}
        insideCourtCount={insideCourtCount}
      />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0f2a5e] via-[#153a80] to-orange-950 p-6 text-white shadow-md sm:p-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center rounded-full bg-orange-500/20 px-3 py-1 text-xs font-semibold text-orange-300 ring-1 ring-inset ring-orange-500/30">
                Open Parent Portal • No Login Required
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                Track Court Time, Attendance &amp; Tournaments
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-blue-100/90">
                Instantly check your child&apos;s membership status, whether
                they are currently inside or outside the court, court hours, and
                live tournaments.
              </p>
            </div>
            <img
              src="/logo.jpeg"
              alt={academyName}
              className="hidden h-24 w-36 shrink-0 rounded-xl object-cover shadow-md ring-1 ring-white/20 sm:block"
            />
          </div>
        </section>

        {/* Quick Navigation Cards */}
        <section className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/court"
            className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm transition hover:border-orange-400 hover:shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Live Court Status
                </p>
                <p className="text-lg font-bold text-slate-900">
                  {insideCourtCount} Students Inside Court
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-orange-600" />
          </Link>

          <Link
            href="/tournaments"
            className="group flex items-center justify-between rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm transition hover:border-orange-400 hover:shadow-md"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500">
                  Draws, Scores &amp; Attendance
                </p>
                <p className="text-lg font-bold text-slate-900">
                  View Tournaments ({tournamentsCount})
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-orange-600" />
          </Link>
        </section>

        {/* Student Lookup */}
        <section>
          <ParentPortalLookup />
        </section>
      </main>

      {/* Floating WhatsApp Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Contact Academy on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-700"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">Chat with Academy</span>
      </a>
    </div>
  );
}
