import Link from "next/link";
import { Trophy, Calendar, Users, Award, Swords } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate, getAcademyWhatsAppUrl, getStartOfDay } from "@/lib/utils";
import { ParentHeader } from "@/components/ParentHeader";

export const dynamic = "force-dynamic";

export default async function ParentTournamentsPage() {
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

  return (
    <div className="min-h-screen bg-transparent">
      <ParentHeader
        academyName={academyName}
        whatsappUrl={whatsappUrl}
        insideCourtCount={insideCourtLogs.length}
      />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-6 w-6 text-orange-600" />
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Tournaments, Draws &amp; Results
              </h1>
              <p className="text-xs text-slate-500">
                Click any tournament to view full round scores, teams, and
                attendance records.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {tournaments.length} total
          </span>
        </div>

        {tournaments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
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
                      <h2 className="mt-2 text-base font-bold text-slate-900">
                        {t.title}
                      </h2>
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

                  {t.matches.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <Swords className="h-3.5 w-3.5 text-orange-500" />
                        Matches ({t.matches.length})
                      </h3>
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-orange-600">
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
      </main>
    </div>
  );
}
