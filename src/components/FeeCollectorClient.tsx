"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { IndianRupee, CheckCircle2, Search, Trophy } from "lucide-react";
import { collectFeePayment } from "@/actions/fees";
import { markParticipantPaid } from "@/actions/tournaments";
import { formatDate, formatDateTime } from "@/lib/utils";

export interface FeeStudentOption {
  id: string;
  regNo: string;
  fullName: string;
  membershipValidUntil: string;
}

export interface FeePaymentRow {
  id: string;
  studentName: string;
  regNo: string;
  amount: number;
  paymentMode: string;
  collectedByName: string | null;
  paidAt: string;
  validUntil: string;
}

export interface TournamentFeeRow {
  id: string;
  participantCode: string;
  fullName: string;
  tournamentId: string;
  tournamentTitle: string;
  tournamentStatus: string;
  entryFee: number;
  feePaid: boolean;
  paymentMode: string | null;
}

export interface FeeReportSummary {
  todayTotal: number;
  monthTotal: number;
  cashTotal: number;
  upiTotal: number;
  tournamentPaidTotal: number;
  tournamentPendingTotal: number;
}

export function FeeCollectorClient({
  students,
  recentPayments,
  tournamentFees,
  summary,
}: {
  students: FeeStudentOption[];
  recentPayments: FeePaymentRow[];
  tournamentFees: TournamentFeeRow[];
  summary: FeeReportSummary;
}) {
  const [search, setSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [amount, setAmount] = useState("1500");
  const [durationDays, setDurationDays] = useState<"30" | "90">("30");
  const [paymentMode, setPaymentMode] = useState<"CASH" | "UPI">("UPI");
  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredStudents = students.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.regNo.toLowerCase().includes(q) ||
      s.fullName.toLowerCase().includes(q)
    );
  });

  function handleSearchChange(value: string) {
    setSearch(value);
    const q = value.trim().toLowerCase();
    if (!q) return;
    const exactMatch = students.find((s) => s.regNo.toLowerCase() === q);
    if (exactMatch) {
      setSelectedStudentId(exactMatch.id);
      return;
    }
    const matches = students.filter(
      (s) =>
        s.regNo.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q)
    );
    if (matches.length === 1) {
      setSelectedStudentId(matches[0].id);
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await collectFeePayment(formData);
      setFeedback(res);
      if (res.success) {
        setSelectedStudentId("");
        setSearch("");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Fee Collection &amp; Reports
        </h1>
        <p className="text-sm text-blue-200/80">
          Record academy &amp; tournament fees (Cash/UPI) and track collection
          totals.
        </p>
      </div>

      {/* Collection Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Today (Academy)
          </p>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            ₹{summary.todayTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-orange-700">
            Academy (Month)
          </p>
          <p className="mt-2 text-2xl font-bold text-orange-700">
            ₹{summary.monthTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">
            Tournament Paid
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            ₹{summary.tournamentPaidTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-amber-800">
            Tournament Pending
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-800">
            ₹{summary.tournamentPendingTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-semibold uppercase text-slate-500">
            UPI / Cash (Total)
          </p>
          <p className="mt-2 text-sm font-bold text-slate-900">
            UPI: ₹{summary.upiTotal}
          </p>
          <p className="text-sm font-bold text-slate-700">
            Cash: ₹{summary.cashTotal}
          </p>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.success
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2"
        >
          <h2 className="text-base font-bold text-slate-900">
            Record Academy Payment
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Filter Student
            </label>
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Type Reg No (e.g. BC101) or Name..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
              />
            </div>

            <select
              name="studentId"
              required
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
            >
              <option value="">-- Select Student --</option>
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.regNo} — {s.fullName} (Valid:{" "}
                  {formatDate(s.membershipValidUntil)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Amount (₹)
            </label>
            <input
              name="amount"
              type="number"
              min={1}
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Extension Duration
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["30", "90"] as const).map((days) => (
                <label
                  key={days}
                  className={`flex cursor-pointer items-center justify-center rounded-xl border py-2.5 text-sm font-semibold transition ${
                    durationDays === days
                      ? "border-orange-600 bg-orange-50 text-orange-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="durationDays"
                    value={days}
                    checked={durationDays === days}
                    onChange={() => setDurationDays(days)}
                    className="sr-only"
                  />
                  {days} Days
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
              Payment Mode
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["UPI", "CASH"] as const).map((mode) => (
                <label
                  key={mode}
                  className={`flex cursor-pointer items-center justify-center rounded-xl border py-2.5 text-sm font-semibold transition ${
                    paymentMode === mode
                      ? "border-orange-600 bg-orange-50 text-orange-700"
                      : "border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMode"
                    value={mode}
                    checked={paymentMode === mode}
                    onChange={() => setPaymentMode(mode)}
                    className="sr-only"
                  />
                  {mode}
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60"
          >
            <IndianRupee className="h-4 w-4" />
            {isPending ? "Recording..." : "Collect & Extend Membership"}
          </button>
        </form>

        {/* Recent Academy Payments */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-3">
          <h2 className="mb-4 text-base font-bold text-slate-900">
            Recent Academy Fee Payments
          </h2>

          {recentPayments.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No academy fee payments recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="pb-2.5 pr-3">Student</th>
                    <th className="pb-2.5 pr-3">Amount</th>
                    <th className="pb-2.5 pr-3">Mode</th>
                    <th className="pb-2.5 pr-3">Collected By</th>
                    <th className="pb-2.5 pr-3">New Validity</th>
                    <th className="pb-2.5">Paid On</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 pr-3">
                        <span className="font-semibold text-slate-900">
                          {p.studentName}
                        </span>
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                          {p.regNo}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        ₹{p.amount}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {p.paymentMode}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-xs font-medium text-slate-600">
                        {p.collectedByName || "Admin"}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">
                        {formatDate(p.validUntil)}
                      </td>
                      <td className="py-2.5 text-xs text-slate-500">
                        {formatDateTime(p.paidAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Tournament Entry Fees Tracking */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Trophy className="h-5 w-5 text-orange-600" />
          <h2 className="text-base font-bold text-slate-900">
            Tournament Entry Fees ({tournamentFees.length})
          </h2>
        </div>

        {tournamentFees.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No tournament registrations yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="pb-2.5 pr-3">ID</th>
                  <th className="pb-2.5 pr-3">Player</th>
                  <th className="pb-2.5 pr-3">Tournament</th>
                  <th className="pb-2.5 pr-3">Entry Fee</th>
                  <th className="pb-2.5 pr-3">Status</th>
                  <th className="pb-2.5 text-right">Collect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tournamentFees.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-2.5 pr-3 font-mono text-xs font-bold text-orange-700">
                      {entry.participantCode}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">
                      {entry.fullName}
                    </td>
                    <td className="py-2.5 pr-3 text-xs">
                      <Link
                        href={`/admin/tournaments/${entry.tournamentId}`}
                        className="font-semibold text-slate-700 hover:text-orange-600"
                      >
                        {entry.tournamentTitle}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900">
                      ₹{entry.entryFee}
                    </td>
                    <td className="py-2.5 pr-3">
                      {entry.feePaid ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          Paid ({entry.paymentMode || "CASH"})
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {!entry.feePaid &&
                        entry.tournamentStatus !== "COMPLETED" && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  const res = await markParticipantPaid(
                                    entry.id,
                                    entry.tournamentId,
                                    "UPI"
                                  );
                                  setFeedback(res);
                                })
                              }
                              className="rounded-lg bg-orange-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                            >
                              Collect UPI
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  const res = await markParticipantPaid(
                                    entry.id,
                                    entry.tournamentId,
                                    "CASH"
                                  );
                                  setFeedback(res);
                                })
                              }
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                            >
                              Collect Cash
                            </button>
                          </div>
                        )}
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
