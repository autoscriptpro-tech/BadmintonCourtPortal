import Link from "next/link";
import {
  Users,
  QrCode,
  AlertTriangle,
  Trophy,
  IndianRupee,
  ArrowRight,
  CheckCircle2,
  XCircle,
  MessageCircle,
  Wallet,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  getEndOfDay,
  getStartOfDay,
} from "@/lib/utils";
import { StudentCheckOutButton } from "@/components/StudentCheckOutButton";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const now = new Date();
  const startOfToday = getStartOfDay(now);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const threeDaysLater = getEndOfDay(
    new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
  );

  const [
    activeStudentsCount,
    todaysAttendanceCount,
    pendingStudents,
    activeTournamentsCount,
    recentLogs,
    monthPayments,
    unpaidTournamentEntries,
    paidTournamentEntries,
    insideCourtLogs,
  ] = await Promise.all([
    prisma.student.count({ where: { isActive: true } }),
    prisma.attendanceLog.count({
      where: { scannedAt: { gte: startOfToday } },
    }),
    prisma.student.findMany({
      where: {
        isActive: true,
        membershipValidUntil: { lte: threeDaysLater },
      },
      orderBy: { membershipValidUntil: "asc" },
      take: 8,
    }),
    prisma.tournament.count({
      where: { status: { in: ["UPCOMING", "ONGOING"] } },
    }),
    prisma.attendanceLog.findMany({
      orderBy: { scannedAt: "desc" },
      take: 8,
      include: {
        student: { select: { id: true, fullName: true, regNo: true } },
      },
    }),
    prisma.feePayment.findMany({
      where: { paidAt: { gte: startOfMonth } },
      orderBy: { paidAt: "desc" },
      include: {
        student: { select: { fullName: true, regNo: true } },
      },
    }),
    prisma.tournamentParticipant.findMany({
      where: { feePaid: false },
      include: {
        tournament: { select: { id: true, title: true, entryFee: true } },
      },
      take: 6,
    }),
    prisma.tournamentParticipant.findMany({
      where: { feePaid: true },
      select: {
        paymentMode: true,
        tournament: { select: { entryFee: true } },
      },
    }),
    prisma.attendanceLog.findMany({
      where: {
        scannedAt: { gte: startOfToday },
        scanStatus: "SUCCESS",
        checkOutAt: null,
      },
      orderBy: { scannedAt: "desc" },
      include: {
        student: {
          select: {
            id: true,
            regNo: true,
            fullName: true,
            parentPhone: true,
          },
        },
      },
    }),
  ]);

  const seenInCourt = new Set<string>();
  const activeInCourt = insideCourtLogs.filter((l) => {
    if (seenInCourt.has(l.student.id)) return false;
    seenInCourt.add(l.student.id);
    return true;
  });

  let todayRevenue = 0;
  let monthRevenue = 0;
  let monthCash = 0;
  let monthUpi = 0;
  let tournamentRevenue = 0;

  for (const p of monthPayments) {
    monthRevenue += p.amount;
    if (p.paidAt >= startOfToday) todayRevenue += p.amount;
    if (p.paymentMode === "CASH") monthCash += p.amount;
    if (p.paymentMode === "UPI") monthUpi += p.amount;
  }
  for (const t of paidTournamentEntries) {
    tournamentRevenue += t.tournament.entryFee;
    if (t.paymentMode === "UPI") {
      monthUpi += t.tournament.entryFee;
    } else {
      monthCash += t.tournament.entryFee;
    }
  }

  const cards = [
    {
      title: "Inside Court Now",
      value: activeInCourt.length,
      href: "/admin/scanner",
      icon: Users,
      accent: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Active Students",
      value: activeStudentsCount,
      href: "/admin/students",
      icon: Users,
      accent: "bg-orange-100 text-orange-700",
    },
    {
      title: "Today's Check-Ins",
      value: todaysAttendanceCount,
      href: "/admin/scanner",
      icon: QrCode,
      accent: "bg-sky-100 text-sky-700",
    },
    {
      title: "Pending Renewals (≤3 Days)",
      value: pendingStudents.length,
      href: "/admin/defaulters",
      icon: AlertTriangle,
      accent: "bg-amber-100 text-amber-700",
    },
    {
      title: "Active Tournaments",
      value: activeTournamentsCount,
      href: "/admin/tournaments",
      icon: Trophy,
      accent: "bg-purple-100 text-purple-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Dashboard Overview
          </h1>
          <p className="text-sm text-blue-200/80">
            Real-time snapshot of attendance, fee collection reports, pending
            payments, and tournaments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/scanner"
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700"
          >
            <QrCode className="h-4 w-4" />
            QR In/Out Scanner
          </Link>
          <Link
            href="/admin/fees"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <IndianRupee className="h-4 w-4 text-orange-600" />
            Collect Fee
          </Link>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-orange-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-orange-600" />
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">
                {card.value}
              </p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                {card.title}
              </p>
            </Link>
          );
        })}
      </div>

      {/* Students Currently Inside Court */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <h2 className="text-base font-bold text-slate-900">
              Students Currently Inside Court ({activeInCourt.length})
            </h2>
          </div>
          <Link
            href="/admin/scanner"
            className="text-xs font-semibold text-orange-600 hover:underline"
          >
            Open Scanner →
          </Link>
        </div>

        {activeInCourt.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-500">
            No students currently inside the court.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeInCourt.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="flex items-center gap-2.5">
                  <Link
                    href={`/admin/students/${log.student.id}`}
                    className="font-semibold text-slate-900 hover:text-orange-600"
                  >
                    {log.student.fullName}
                  </Link>
                  <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-xs font-bold text-orange-400">
                    {log.student.regNo}
                  </span>
                  <span className="text-xs text-slate-500">
                    {log.student.parentPhone}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-medium text-emerald-700">
                    In: {formatDateTime(log.scannedAt)}
                  </span>
                  <StudentCheckOutButton logId={log.id} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fee Collection Reports & Pending Payments */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Fee Collection Report */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-orange-600" />
              <h2 className="text-base font-bold text-slate-900">
                Fee Collection Report
              </h2>
            </div>
            <Link
              href="/admin/fees"
              className="text-xs font-semibold text-orange-600 hover:underline"
            >
              Full Report →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Today
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                ₹{todayRevenue}
              </p>
            </div>
            <div className="rounded-xl bg-orange-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-orange-700">
                This Month
              </p>
              <p className="mt-1 text-lg font-bold text-orange-700">
                ₹{monthRevenue}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Tournament Fees
              </p>
              <p className="mt-1 text-lg font-bold text-emerald-700">
                ₹{tournamentRevenue}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                UPI / Cash (Total)
              </p>
              <p className="mt-1 text-xs font-bold text-slate-900">
                ₹{monthUpi} / ₹{monthCash}
              </p>
            </div>
          </div>

          <div className="mt-4 border-t border-slate-100 pt-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Latest Collections
            </h3>
            {monthPayments.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                No fee collections this month yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {monthPayments.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-800">
                        {p.student.fullName}
                      </span>
                      <span className="ml-1.5 font-mono text-slate-500">
                        ({p.student.regNo})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                        {p.paymentMode}
                      </span>
                      <span className="font-bold text-emerald-700">
                        ₹{p.amount}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Pending Payments */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-bold text-slate-900">
                Pending Payments
              </h2>
            </div>
            <Link
              href="/admin/defaulters"
              className="text-xs font-semibold text-orange-600 hover:underline"
            >
              View All →
            </Link>
          </div>

          {pendingStudents.length === 0 &&
          unpaidTournamentEntries.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
              No pending membership or tournament payments.
            </p>
          ) : (
            <div className="space-y-3">
              {pendingStudents.map((student) => {
                const isOverdue =
                  getEndOfDay(student.membershipValidUntil) < now;
                const formattedDate = formatDate(student.membershipValidUntil);
                const whatsappHref = `https://wa.me/91${student.parentPhone}?text=${encodeURIComponent(
                  `Hi, reminder that ${student.fullName}'s badminton academy fee is due on ${formattedDate}. Please renew to continue uninterrupted.`
                )}`;

                return (
                  <div
                    key={student.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">
                        {student.fullName}
                      </span>
                      <span className="ml-1.5 font-mono text-slate-500">
                        {student.regNo}
                      </span>
                      <p
                        className={`mt-0.5 font-medium ${
                          isOverdue ? "text-rose-600" : "text-amber-700"
                        }`}
                      >
                        {isOverdue ? "Overdue" : "Due"}: {formattedDate}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Link
                        href="/admin/fees"
                        className="rounded-lg bg-zinc-900 px-2.5 py-1.5 font-semibold text-white hover:bg-zinc-800"
                      >
                        Collect
                      </Link>
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Remind
                      </a>
                    </div>
                  </div>
                );
              })}

              {unpaidTournamentEntries.length > 0 && (
                <div className="border-t border-slate-100 pt-2">
                  <p className="mb-1.5 text-[11px] font-semibold uppercase text-slate-500">
                    Unpaid Tournament Entries
                  </p>
                  {unpaidTournamentEntries.map((entry) => (
                    <Link
                      key={entry.id}
                      href={`/admin/tournaments/${entry.tournament.id}`}
                      className="flex items-center justify-between py-1.5 text-xs hover:text-orange-600"
                    >
                      <span>
                        <span className="font-semibold text-slate-800">
                          {entry.fullName}
                        </span>{" "}
                        <span className="text-slate-500">
                          ({entry.tournament.title})
                        </span>
                      </span>
                      <span className="font-semibold text-amber-700">
                        ₹{entry.tournament.entryFee} Unpaid
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Recent Attendance Activity */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            Recent In / Out Attendance Scans
          </h2>
          <Link
            href="/admin/scanner"
            className="text-xs font-semibold text-orange-600 hover:underline"
          >
            Go to Scanner →
          </Link>
        </div>

        {recentLogs.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
            No attendance scans recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div className="flex items-center gap-3">
                  {log.scanStatus === "SUCCESS" ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  ) : log.scanStatus === "EXPIRED" ? (
                    <XCircle className="h-4 w-4 text-rose-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                  )}
                  <Link
                    href={`/admin/students/${log.student.id}`}
                    className="hover:text-orange-600"
                  >
                    <span className="font-semibold text-slate-900">
                      {log.student.fullName}
                    </span>
                    <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                      {log.student.regNo}
                    </span>
                  </Link>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">
                    In: {formatDateTime(log.scannedAt)}
                    {log.checkOutAt
                      ? ` • Out: ${formatDateTime(log.checkOutAt)}`
                      : ""}
                    {log.durationMinutes != null
                      ? ` (${formatDuration(log.durationMinutes)})`
                      : ""}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      log.scanStatus === "SUCCESS"
                        ? "bg-emerald-100 text-emerald-800"
                        : log.scanStatus === "EXPIRED"
                          ? "bg-rose-100 text-rose-800"
                          : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {log.scanStatus}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
