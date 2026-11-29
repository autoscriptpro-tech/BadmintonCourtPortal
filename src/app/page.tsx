import Link from "next/link";
import {
  Trophy,
  Calendar,
  Users,
  MessageCircle,
  Shield,
  Award,
  Swords,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate, getAcademyWhatsAppUrl, getStartOfDay } from "@/lib/utils";
import { ParentPortalLookup } from "@/components/ParentPortalLookup";

export const dynamic = "force-dynamic";

export default async function ParentPortalPage() {
  const academyName =
    process.env.NEXT_PUBLIC_ACADEMY_NAME || "Mount Carmel Badminton Academy";
  const whatsappUrl = getAcademyWhatsAppUrl();
  const startOfToday = getStartOfDay(new Date());

  const [tournaments, insideCourtLogs] = await Promise.all([
    prisma.tournament.findMany({
      orderBy: [{ startDate: "desc" }],
      include: {
        teams: {
          include: {
            player1: { select: { fullName: true } },
            player2: { select: { fullName: true } },
          },
          orderBy: { teamName: "asc" },
        },
        matches: {
          orderBy: [{ roundNumber: "asc" }, { createdAt: "asc" }],
          include: {
            team1: { select: { teamName: true } },
            team2: { select: { teamName: true } },
            winnerTeam: { select: { teamName: true } },
          },
        },
        _count: {
          select: { participants: true },
        },
      },
    }),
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
    <div className="min-h-screen bg-slate-50/75">
      {/* Dark Charcoal Header matching Logo */}
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={academyName}
              className="h-11 w-auto object-contain"
            />
            <div>
              <span className="block text-sm font-bold text-white sm:text-base">
                {academyName}
              </span>
              <span className="block text-xs font-medium text-orange-400">
                Parent Portal
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:text-sm"
            >
              <MessageCircle className="h-4 w-4" />
              <span className="hidden sm:inline">WhatsApp Inquiry</span>
              <span className="sm:hidden">WhatsApp</span>
            </a>

            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 transition hover:border-orange-500 hover:text-white sm:text-sm"
            >
              <Shield className="h-4 w-4 text-orange-400" />
              Admin
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        {/* Hero */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-orange-950 p-6 text-white shadow-md sm:p-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center rounded-full bg-orange-500/20 px-3 py-1 text-xs font-semibold text-orange-300 ring-1 ring-inset ring-orange-500/30">
                Open Parent Portal • No Login Required
              </span>
              <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                Track Court Time, Attendance &amp; Tournaments
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-zinc-300">
                Instantly verify your child&apos;s membership status, view
                daily/monthly/lifetime court hours, check in/out logs, and
                follow tournament rounds, scores, and winners.
              </p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/15">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span>
                  Students Currently Inside Court:{" "}
                  <strong className="text-orange-300">{insideCourtCount}</strong>
                </span>
              </div>
            </div>
            <img
              src="/logo.png"
              alt={academyName}
              className="hidden h-24 w-auto shrink-0 object-contain opacity-95 sm:block"
            />
          </div>
        </section>

        {/* Student Lookup */}
        <section>
          <ParentPortalLookup />
        </section>

        {/* Tournaments View */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-orange-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Tournaments, Draws &amp; Results
              </h2>
            </div>
            <span className="text-xs font-medium text-slate-500">
              {tournaments.length} total
            </span>
          </div>

          {tournaments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No tournaments scheduled yet. Check back soon!
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {tournaments.map((t) => {
                const winnerTeam = t.teams.find(
                  (team) => team.id === t.winnerTeamId
                );
                const runnerUpTeam = t.teams.find(
                  (team) => team.id === t.runnerUpTeamId
                );

                return (
                  <Link
                    key={t.id}
                    href={`/tournaments/${t.id}`}
                    className="group flex flex-col rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm transition hover:border-orange-400 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            t.status === "ONGOING"
                              ? "bg-orange-100 text-orange-800"
                              : t.status === "COMPLETED"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-sky-100 text-sky-800"
                          }`}
                        >
                          {t.status}
                        </span>
                        <h3 className="mt-2 text-base font-bold text-slate-900">
                          {t.title}
                        </h3>
                      </div>
                      <span className="rounded-lg bg-zinc-900 px-2.5 py-1 text-xs font-bold text-orange-400">
                        {t.format}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                      <div>
                        <span className="block text-slate-400">Start Date</span>
                        <span className="mt-0.5 flex items-center gap-1 font-semibold text-slate-800">
                          <Calendar className="h-3.5 w-3.5 text-orange-500" />
                          {formatDate(t.startDate)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Entry Fee</span>
                        <span className="mt-0.5 block font-semibold text-slate-800">
                          ₹{t.entryFee}
                        </span>
                      </div>
                      <div>
                        <span className="block text-slate-400">Players</span>
                        <span className="mt-0.5 flex items-center gap-1 font-semibold text-slate-800">
                          <Users className="h-3.5 w-3.5 text-orange-500" />
                          {t._count.participants}
                        </span>
                      </div>
                    </div>

                    {/* Winner & Runner-Up */}
                    {(winnerTeam || runnerUpTeam) && (
                      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-gradient-to-r from-zinc-900 to-orange-950 p-3 text-xs text-white">
                        <div>
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-amber-300">
                            <Trophy className="h-3 w-3" />
                            Winner
                          </span>
                          <span className="mt-0.5 block font-bold">
                            {winnerTeam ? winnerTeam.teamName : "—"}
                          </span>
                        </div>
                        <div>
                          <span className="flex items-center gap-1 text-[10px] font-bold uppercase text-zinc-300">
                            <Award className="h-3 w-3" />
                            Runner-Up
                          </span>
                          <span className="mt-0.5 block font-bold">
                            {runnerUpTeam ? runnerUpTeam.teamName : "—"}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Round Matches & Results */}
                    {t.matches.length > 0 && (
                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                          <Swords className="h-3.5 w-3.5 text-orange-500" />
                          Round Matches &amp; Results ({t.matches.length})
                        </h4>
                        <ul className="space-y-1.5">
                          {t.matches.map((m) => (
                            <li
                              key={m.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs"
                            >
                              <span className="font-semibold text-orange-700">
                                {m.roundName}
                              </span>
                              <span className="text-slate-800">
                                {m.team1.teamName}{" "}
                                <span className="font-mono font-bold text-slate-900">
                                  {m.team1Score !== null && m.team2Score !== null
                                    ? `${m.team1Score}-${m.team2Score}`
                                    : "vs"}
                                </span>{" "}
                                {m.team2.teamName}
                              </span>
                              {m.winnerTeam && (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                                  W: {m.winnerTeam.teamName}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Published Teams */}
                    <div className="mt-4 flex-1 border-t border-slate-100 pt-3">
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Published Teams ({t.teams.length})
                      </h4>
                      {t.teams.length === 0 ? (
                        <p className="text-xs text-slate-400">
                          Team allocations will be published soon.
                        </p>
                      ) : (
                        <ul className="space-y-1.5">
                          {t.teams.map((team) => (
                            <li
                              key={team.id}
                              className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs"
                            >
                              <span className="font-semibold text-slate-800">
                                {team.teamName}
                              </span>
                              <span className="text-slate-600">
                                {team.player1.fullName}
                                {team.player2
                                  ? ` & ${team.player2.fullName}`
                                  : ""}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-orange-600">
                      <span>View Full Tournament Info</span>
                      <span className="transition group-hover:translate-x-0.5">
                        →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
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
