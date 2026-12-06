"use client";

import { useState, useTransition } from "react";
import {
  Search,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  UserCheck,
  Timer,
} from "lucide-react";
import {
  lookupStudentByRegNo,
  type PublicStudentLookupResult,
} from "@/actions/portal";
import { formatDate, formatDuration } from "@/lib/utils";

export function ParentPortalLookup() {
  const [regNo, setRegNo] = useState("");
  const [result, setResult] = useState<PublicStudentLookupResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await lookupStudentByRegNo(regNo);
      setResult(res);
    });
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Student Membership &amp; Court Time Lookup
        </h2>
        <p className="text-sm text-slate-500">
          Enter your child&apos;s Registration Number (e.g.,{" "}
          <span className="font-mono font-medium text-slate-700">BC101</span>) to
          check fee validity, court time, and recent in/out check-ins.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={regNo}
            onChange={(e) => setRegNo(e.target.value)}
            placeholder="Enter Registration No (e.g. BC101)"
            className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-medium uppercase text-slate-900 placeholder:normal-case placeholder:text-slate-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            required
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-60"
        >
          {isPending ? "Checking..." : "Check Status"}
        </button>
      </form>

      {result && !result.found && (
        <div className="mt-5 flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <XCircle className="h-5 w-5 shrink-0 text-rose-600" />
          <span>{result.error}</span>
        </div>
      )}

      {result?.found && result.student && (
        <div className="mt-6 space-y-5 border-t border-slate-100 pt-5">
          <div className="flex flex-col justify-between gap-4 rounded-xl bg-slate-50 p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              {result.student.photoUrl ? (
                <img
                  src={result.student.photoUrl}
                  alt={result.student.fullName}
                  className="h-12 w-12 rounded-xl object-cover ring-2 ring-orange-500/30"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-700">
                  <UserCheck className="h-6 w-6" />
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-slate-900">
                    {result.student.fullName}
                  </h3>
                  <span className="rounded-md bg-zinc-900 px-2 py-0.5 font-mono text-xs font-semibold text-orange-400">
                    {result.student.regNo}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Valid Until:{" "}
                  <span className="font-medium text-slate-700">
                    {formatDate(result.student.membershipValidUntil)}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {result.student.isInCourt ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold text-orange-800">
                  <span className="h-2 w-2 rounded-full bg-orange-600" />
                  Inside Court
                  {result.student.currentInTime &&
                    ` (In: ${new Date(
                      result.student.currentInTime
                    ).toLocaleTimeString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })})`}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
                  Outside Court
                </span>
              )}
              <StatusBadge status={result.student.feeStatus} />
            </div>
          </div>

          {/* Court Time Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="flex items-center justify-center gap-1 text-[11px] font-semibold uppercase text-slate-500">
                <Timer className="h-3.5 w-3.5 text-orange-500" />
                Today
              </p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatDuration(result.student.courtTime.dailyMinutes)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                This Month
              </p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatDuration(result.student.courtTime.monthlyMinutes)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Lifetime
              </p>
              <p className="mt-1 text-base font-bold text-orange-600">
                {formatDuration(result.student.courtTime.lifetimeMinutes)}
              </p>
            </div>
          </div>

          <div>
            <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Clock className="h-3.5 w-3.5 text-orange-500" />
              Recent In / Out Attendance Logs
            </h4>

            {result.student.recentAttendance.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 py-5 text-center text-sm text-slate-500">
                No attendance scans recorded yet.
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3.5 py-2.5">Date</th>
                      <th className="px-3.5 py-2.5">In</th>
                      <th className="px-3.5 py-2.5">Out</th>
                      <th className="px-3.5 py-2.5">Duration</th>
                      <th className="px-3.5 py-2.5 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {result.student.recentAttendance.map((log) => {
                      const inDate = new Date(log.scannedAt);
                      const outDate = log.checkOutAt
                        ? new Date(log.checkOutAt)
                        : null;
                      const timeOpts: Intl.DateTimeFormatOptions = {
                        hour: "2-digit",
                        minute: "2-digit",
                      };
                      return (
                        <tr key={log.id} className="hover:bg-slate-50/70">
                          <td className="px-3.5 py-2.5 font-medium text-slate-800">
                            {formatDate(inDate)}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-700">
                            {inDate.toLocaleTimeString("en-IN", timeOpts)}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-600">
                            {outDate ? (
                              outDate.toLocaleTimeString("en-IN", timeOpts)
                            ) : log.scanStatus === "SUCCESS" ? (
                              <span className="font-semibold text-orange-600">
                                On Court
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-3.5 py-2.5 font-semibold text-slate-800">
                            {log.durationMinutes != null
                              ? formatDuration(log.durationMinutes)
                              : "—"}
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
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
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({
  status,
}: {
  status: "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "INACTIVE";
}) {
  if (status === "ACTIVE") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
        <CheckCircle2 className="h-4 w-4" />
        Fee Active
      </span>
    );
  }
  if (status === "EXPIRING_SOON") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
        <AlertTriangle className="h-4 w-4" />
        Renewal Due Soon
      </span>
    );
  }
  if (status === "EXPIRED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-800">
        <XCircle className="h-4 w-4" />
        Fee Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-700">
      <AlertTriangle className="h-4 w-4" />
      Inactive
    </span>
  );
}
