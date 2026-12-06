import { prisma } from "@/lib/prisma";
import { FeeCollectorClient } from "@/components/FeeCollectorClient";
import { getStartOfDay } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminFeesPage() {
  const now = new Date();
  const startOfToday = getStartOfDay(now);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [students, payments, monthPayments, tournamentEntries] =
    await Promise.all([
      prisma.student.findMany({
        orderBy: { regNo: "asc" },
        select: {
          id: true,
          regNo: true,
          fullName: true,
          membershipValidUntil: true,
        },
      }),
      prisma.feePayment.findMany({
        orderBy: { paidAt: "desc" },
        take: 25,
        include: {
          student: { select: { fullName: true, regNo: true } },
        },
      }),
      prisma.feePayment.findMany({
        where: { paidAt: { gte: startOfMonth } },
        select: { amount: true, paymentMode: true, paidAt: true },
      }),
      prisma.tournamentParticipant.findMany({
        orderBy: [{ feePaid: "asc" }, { participantCode: "desc" }],
        take: 40,
        include: {
          tournament: {
            select: {
              id: true,
              title: true,
              entryFee: true,
              status: true,
            },
          },
        },
      }),
    ]);

  let todayTotal = 0;
  let monthTotal = 0;
  let cashTotal = 0;
  let upiTotal = 0;

  for (const p of monthPayments) {
    monthTotal += p.amount;
    if (p.paidAt >= startOfToday) todayTotal += p.amount;
    if (p.paymentMode === "CASH") cashTotal += p.amount;
    if (p.paymentMode === "UPI") upiTotal += p.amount;
  }

  let tournamentPaidTotal = 0;
  let tournamentPendingTotal = 0;
  for (const entry of tournamentEntries) {
    if (entry.feePaid) {
      tournamentPaidTotal += entry.tournament.entryFee;
      if (entry.paymentMode === "UPI") {
        upiTotal += entry.tournament.entryFee;
      } else {
        cashTotal += entry.tournament.entryFee;
      }
    } else {
      tournamentPendingTotal += entry.tournament.entryFee;
    }
  }

  return (
    <FeeCollectorClient
      students={students.map((s) => ({
        id: s.id,
        regNo: s.regNo,
        fullName: s.fullName,
        membershipValidUntil: s.membershipValidUntil.toISOString(),
      }))}
      recentPayments={payments.map((p) => ({
        id: p.id,
        studentName: p.student.fullName,
        regNo: p.student.regNo,
        amount: p.amount,
        paymentMode: p.paymentMode,
        collectedByName: p.collectedByName,
        paidAt: p.paidAt.toISOString(),
        validUntil: p.validUntil.toISOString(),
      }))}
      tournamentFees={tournamentEntries.map((e) => ({
        id: e.id,
        participantCode: e.participantCode,
        fullName: e.fullName,
        tournamentId: e.tournament.id,
        tournamentTitle: e.tournament.title,
        tournamentStatus: e.tournament.status,
        entryFee: e.tournament.entryFee,
        feePaid: e.feePaid,
        paymentMode: e.paymentMode,
      }))}
      summary={{
        todayTotal,
        monthTotal,
        cashTotal,
        upiTotal,
        tournamentPaidTotal,
        tournamentPendingTotal,
      }}
    />
  );
}
