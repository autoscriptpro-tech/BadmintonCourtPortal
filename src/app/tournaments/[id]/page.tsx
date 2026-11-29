import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Trophy,
  Award,
  Calendar,
  Users,
  Swords,
  MessageCircle,
  ClipboardCheck,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate, formatDateTime, getAcademyWhatsAppUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function PublicTournamentDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const academyName =
    process.env.NEXT_PUBLIC_ACADEMY_NAME || "Mount Carmel Badminton Academy";
  const whatsappUrl = getAcademyWhatsAppUrl();

  const tournament = await prisma.tournament.findUnique({
    where: { id: params.id },
    include: {
      participants: {
        orderBy: { participantCode: "asc" },
        select: {
          id: true,
          participantCode: true,
          fullName: true,
          studentId: true,
        },
      },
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
      attendanceLogs: {
        orderBy: { loggedAt: "desc" },
        include: {
          participant: {
            select: {
              participantCode: true,
              fullName: true,
              studentId: true,
            },
          },
        },
      },
    },
  });

  if (!tournament) {
    notFound();
  }

  const winnerTeam = tournament.teams.find(
    (t) => t.id === tournament.winnerTeamId
  );
  const runnerUpTeam = tournament.teams.find(
    (t) => t.id === tournament.runnerUpTeamId
  );

  return (
    <div className="min-h-screen bg-slate-50/75">
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={academyName}
              className="h-10 w-auto object-contain"
            />
            <div>
              <span className="block text-sm font-bold text-white sm:text-base">
                {academyName}
              </span>
              <span className="block text-xs font-medium text-orange-400">
                Tournament Info
              </span>
            </div>
          </Link>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 sm:text-sm"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 hover:text-orange-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Parent Portal
        </Link>

        {/* Tournament Overview Card */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  tournament.status === "ONGOING"
                    ? "bg-orange-100 text-orange-800"
                    : tournament.status === "COMPLETED"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-sky-100 text-sky-800"
                }`}
              >
                {tournament.status}
              </span>
              <h1 className="mt-2 text-2xl font-bold text-slate-900">
                {tournament.title}
              </h1>
            </div>
            <span className="rounded-lg bg-zinc-900 px-3 py-1 text-xs font-bold text-orange-400">
              {tournament.format}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
            <div>
              <span className="block text-xs text-slate-500">Start Date</span>
              <span className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-900">
                <Calendar className="h-4 w-4 text-orange-500" />
                {formatDate(tournament.startDate)}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Entry Fee</span>
              <span className="mt-0.5 block font-semibold text-slate-900">
                ₹{tournament.entryFee}
              </span>
            </div>
            <div>
              <span className="block text-xs text-slate-500">Players</span>
              <span className="mt-0.5 flex items-center gap-1.5 font-semibold text-slate-900">
                <Users className="h-4 w-4 text-orange-500" />
                {tournament.participants.length}
              </span>
            </div>
          </div>

          {(winnerTeam || runnerUpTeam) && (
            <div className="mt-5 grid gap-3 rounded-xl bg-gradient-to-r from-zinc-900 to-orange-950 p-4 text-white sm:grid-cols-2">
              <div>
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-amber-300">
                  <Trophy className="h-4 w-4" />
                  Winner
                </span>
                <p className="mt-1 text-lg font-bold">
                  {winnerTeam ? winnerTeam.teamName : "—"}
                </p>
              </div>
              <div>
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase text-zinc-300">
                  <Award className="h-4 w-4" />
                  Runner-Up
                </span>
                <p className="mt-1 text-lg font-bold">
                  {runnerUpTeam ? runnerUpTeam.teamName : "—"}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Round Matches & Results */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
            <Swords className="h-5 w-5 text-orange-600" />
            Round Pairings &amp; Results ({tournament.matches.length})
          </h2>

          {tournament.matches.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              Match pairings have not been published yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {tournament.matches.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-lg bg-zinc-900 px-2.5 py-0.5 text-xs font-bold text-orange-400">
                      {m.roundName}
                    </span>
                    <span
                      className={`font-semibold ${
                        m.winnerTeamId === m.team1Id
                          ? "text-emerald-700"
                          : "text-slate-900"
                      }`}
                    >
                      {m.team1.teamName}
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-900">
                      {m.team1Score !== null && m.team2Score !== null
                        ? `${m.team1Score} - ${m.team2Score}`
                        : "vs"}
                    </span>
                    <span
                      className={`font-semibold ${
                        m.winnerTeamId === m.team2Id
                          ? "text-emerald-700"
                          : "text-slate-900"
                      }`}
                    >
                      {m.team2.teamName}
                    </span>
                  </div>
                  {m.winnerTeam && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                      Winner: {m.winnerTeam.teamName}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Published Teams & Participants */}
        <div className="grid gap-6 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">
              Published Teams ({tournament.teams.length})
            </h2>
            {tournament.teams.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                Teams will be published soon.
              </p>
            ) : (
              <ul className="space-y-2">
                {tournament.teams.map((team) => (
                  <li
                    key={team.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm"
                  >
                    <span className="font-semibold text-slate-900">
                      {team.teamName}
                    </span>
                    <span className="text-xs text-slate-600">
                      {team.player1.fullName}
                      {team.player2 ? ` & ${team.player2.fullName}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">
              Participants ({tournament.participants.length})
            </h2>
            {tournament.participants.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No participants registered yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {tournament.participants.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm"
                  >
                    <div>
                      <span className="mr-2 font-mono text-xs font-bold text-orange-700">
                        {p.participantCode}
                      </span>
                      <span className="font-medium text-slate-900">
                        {p.fullName}
                      </span>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200">
                      {p.studentId ? "Academy" : "Open"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Tournament Attendance Records */}
        <section className="rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
            <ClipboardCheck className="h-5 w-5 text-orange-600" />
            Tournament Attendance Records ({tournament.attendanceLogs.length})
          </h2>

          {tournament.attendanceLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No attendance records logged for this tournament yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="pb-2.5 pr-3">Participation ID</th>
                    <th className="pb-2.5 pr-3">Player</th>
                    <th className="pb-2.5 pr-3">Status</th>
                    <th className="pb-2.5 pr-3">Info</th>
                    <th className="pb-2.5">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tournament.attendanceLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs font-bold text-orange-700">
                        {log.participant.participantCode}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {log.participant.fullName}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            log.status === "PRESENT"
                              ? "bg-emerald-100 text-emerald-800"
                              : log.status === "CHECKED_OUT"
                                ? "bg-sky-100 text-sky-800"
                                : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-700">
                        {log.info || "—"}
                      </td>
                      <td className="py-2.5 text-xs text-slate-500">
                        {formatDateTime(log.loggedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
