import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { TournamentDetailClient } from "@/components/TournamentDetailClient";

export const dynamic = "force-dynamic";

export default async function AdminTournamentDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const [tournament, students] = await Promise.all([
    prisma.tournament.findUnique({
      where: { id: params.id },
      include: {
        participants: {
          orderBy: { participantCode: "asc" },
        },
        teams: {
          include: {
            player1: { select: { fullName: true } },
            player2: { select: { fullName: true } },
          },
          orderBy: { teamName: "asc" },
        },
        attendanceLogs: {
          orderBy: { loggedAt: "desc" },
          include: {
            participant: {
              select: {
                participantCode: true,
                fullName: true,
                phone: true,
                studentId: true,
              },
            },
          },
        },
        matches: {
          orderBy: [{ roundNumber: "asc" }, { createdAt: "asc" }],
          include: {
            team1: { select: { teamName: true } },
            team2: { select: { teamName: true } },
            winnerTeam: { select: { teamName: true } },
          },
        },
      },
    }),
    prisma.student.findMany({
      where: { isActive: true },
      orderBy: { regNo: "asc" },
      select: {
        id: true,
        regNo: true,
        fullName: true,
        parentPhone: true,
      },
    }),
  ]);

  if (!tournament) {
    notFound();
  }

  return (
    <TournamentDetailClient
      tournament={{
        id: tournament.id,
        title: tournament.title,
        format: tournament.format,
        entryFee: tournament.entryFee,
        startDate: tournament.startDate.toISOString(),
        status: tournament.status,
        winnerTeamId: tournament.winnerTeamId,
        runnerUpTeamId: tournament.runnerUpTeamId,
        participants: tournament.participants.map((p) => ({
          id: p.id,
          participantCode: p.participantCode,
          studentId: p.studentId,
          fullName: p.fullName,
          phone: p.phone,
          feePaid: p.feePaid,
          paymentMode: p.paymentMode,
        })),
        teams: tournament.teams.map((t) => ({
          id: t.id,
          teamName: t.teamName,
          player1Id: t.player1Id,
          player1Name: t.player1.fullName,
          player2Id: t.player2Id,
          player2Name: t.player2?.fullName ?? null,
        })),
        attendanceLogs: tournament.attendanceLogs.map((log) => ({
          id: log.id,
          participantCode: log.participant.participantCode,
          fullName: log.participant.fullName,
          phone: log.participant.phone,
          isAcademy: Boolean(log.participant.studentId),
          status: log.status,
          info: log.info,
          loggedAt: log.loggedAt.toISOString(),
        })),
        matches: tournament.matches.map((m) => ({
          id: m.id,
          roundNumber: m.roundNumber,
          roundName: m.roundName,
          team1Id: m.team1Id,
          team1Name: m.team1.teamName,
          team2Id: m.team2Id,
          team2Name: m.team2.teamName,
          team1Score: m.team1Score,
          team2Score: m.team2Score,
          winnerTeamId: m.winnerTeamId,
          winnerTeamName: m.winnerTeam?.teamName ?? null,
          status: m.status,
        })),
      }}
      students={students}
    />
  );
}
