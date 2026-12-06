import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Calendar,
  Timer,
  Clock,
  IndianRupee,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  formatDate,
  formatDateTime,
  formatDuration,
  getStartOfDay,
} from "@/lib/utils";
import { StudentCheckOutButton } from "@/components/StudentCheckOutButton";

export const dynamic = "force-dynamic";

export default async function StudentProfilePage({
  params,
}: {
  params: { id: string };
}) {
  const student = await prisma.student.findUnique({
    where: { id: params.id },
    include: {
      attendanceLogs: {
        orderBy: { scannedAt: "desc" },
      },
      feePayments: {
        orderBy: { paidAt: "desc" },
      },
    },
  });

  if (!student) {
    notFound();
  }

  const now = new Date();
  const startOfToday = getStartOfDay(now);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  let dailyMinutes = 0;
  let monthlyMinutes = 0;
  let lifetimeMinutes = 0;

  for (const log of student.attendanceLogs) {
    const mins = log.durationMinutes ?? 0;
    if (mins > 0) {
      lifetimeMinutes += mins;
      if (log.scannedAt >= startOfMonth) monthlyMinutes += mins;
      if (log.scannedAt >= startOfToday) dailyMinutes += mins;
    }
  }

  const openTodayLog = student.attendanceLogs.find(
    (log) =>
      log.scannedAt >= startOfToday &&
      log.scanStatus === "SUCCESS" &&
      log.checkOutAt === null
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/students"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-orange-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Students
        </Link>
      </div>

      {/* Profile Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          {student.photoUrl ? (
            <img
              src={student.photoUrl}
              alt={student.fullName}
              className="h-20 w-20 rounded-2xl object-cover ring-2 ring-orange-500/40"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
              <User className="h-9 w-9" />
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">
                {student.fullName}
              </h1>
              <span className="rounded-lg bg-zinc-900 px-2.5 py-0.5 font-mono text-xs font-bold text-orange-400">
                {student.regNo}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  student.isActive
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {student.isActive ? "Active" : "Inactive"}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  openTodayLog
                    ? "bg-orange-100 text-orange-800"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {openTodayLog ? "Inside Court" : "Outside Court"}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
              {student.email && (
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-orange-500" />
                  {student.email}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-orange-500" />
                {student.parentPhone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-orange-500" />
                Valid Until: {formatDate(student.membershipValidUntil)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Court Time Summary (Daily, Monthly, Lifetime) */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Timer className="h-4 w-4 text-orange-600" />
            Daily Court Time (Today)
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {formatDuration(dailyMinutes)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Clock className="h-4 w-4 text-orange-600" />
            Monthly Court Time
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {formatDuration(monthlyMinutes)}
          </p>
        </div>

        <div className="rounded-2xl border border-orange-200 bg-gradient-to-br from-zinc-900 to-zinc-950 p-5 text-white shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-400">
            <Timer className="h-4 w-4" />
            Lifetime Court Time
          </div>
          <p className="mt-3 text-3xl font-bold text-white">
            {formatDuration(lifetimeMinutes)}
          </p>
        </div>
      </div>

      {/* In / Out Attendance History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-slate-900">
          In / Out Attendance History ({student.attendanceLogs.length})
        </h2>

        {student.attendanceLogs.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No attendance sessions recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="pb-2.5 pr-3">Check-In Time</th>
                  <th className="pb-2.5 pr-3">Check-Out Time</th>
                  <th className="pb-2.5 pr-3">Court Duration</th>
                  <th className="pb-2.5 pr-3">Status</th>
                  <th className="pb-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {student.attendanceLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">
                      {formatDateTime(log.scannedAt)}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600">
                      {log.checkOutAt
                        ? formatDateTime(log.checkOutAt)
                        : log.scanStatus === "SUCCESS"
                          ? "Still on court"
                          : "—"}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-800">
                      {log.durationMinutes != null
                        ? formatDuration(log.durationMinutes)
                        : "—"}
                    </td>
                    <td className="py-2.5 pr-3">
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
                    </td>
                    <td className="py-2.5 text-right">
                      {log.scanStatus === "SUCCESS" && !log.checkOutAt && (
                        <StudentCheckOutButton logId={log.id} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Fee Payment History */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-900">
          <IndianRupee className="h-4 w-4 text-orange-600" />
          Fee Payment History ({student.feePayments.length})
        </h2>

        {student.feePayments.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No fee payments recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="pb-2.5 pr-3">Paid On</th>
                  <th className="pb-2.5 pr-3">Amount</th>
                  <th className="pb-2.5 pr-3">Mode</th>
                  <th className="pb-2.5">Extended Until</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {student.feePayments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 text-slate-700">
                      {formatDateTime(p.paidAt)}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">
                      ₹{p.amount}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {p.paymentMode}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-700">
                      {formatDate(p.validUntil)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
