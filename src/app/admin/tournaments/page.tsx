import { prisma } from "@/lib/prisma";
import { TournamentsListClient } from "@/components/TournamentsListClient";

export const dynamic = "force-dynamic";

export default async function AdminTournamentsPage() {
  const tournaments = await prisma.tournament.findMany({
    orderBy: { startDate: "desc" },
    include: {
      _count: {
        select: {
          participants: true,
          teams: true,
        },
      },
    },
  });

  return (
    <TournamentsListClient
      tournaments={tournaments.map((t) => ({
        id: t.id,
        title: t.title,
        format: t.format,
        entryFee: t.entryFee,
        startDate: t.startDate.toISOString(),
        status: t.status,
        participantsCount: t._count.participants,
        teamsCount: t._count.teams,
      }))}
    />
  );
}
