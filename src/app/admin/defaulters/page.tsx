import Link from "next/link";
import { MessageCircle, AlertTriangle, IndianRupee } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { formatDate, getEndOfDay } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDefaultersPage() {
  const now = new Date();
  const threeDaysFromNow = getEndOfDay(
    new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
  );

  const defaulters = await prisma.student.findMany({
    where: {
      isActive: true,
      membershipValidUntil: {
        lte: threeDaysFromNow,
      },
    },
    orderBy: { membershipValidUntil: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Fee Defaulters &amp; Upcoming Renewals
          </h1>
          <p className="text-sm text-slate-500">
            Active students whose membership expires within the next 3 days or
            is already overdue.
          </p>
        </div>

        <Link
          href="/admin/fees"
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <IndianRupee className="h-4 w-4" />
          Collect Fee
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {defaulters.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <AlertTriangle className="h-8 w-8 text-emerald-500" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              All active students are up to date!
            </p>
            <p className="text-xs text-slate-500">
              No memberships due in the next 3 days.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">Reg No</th>
                  <th className="px-4 py-3">Student Name</th>
                  <th className="px-4 py-3">Parent Phone</th>
                  <th className="px-4 py-3">Due / Expiry Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">WhatsApp Reminder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {defaulters.map((student) => {
                  const isOverdue = getEndOfDay(student.membershipValidUntil) < now;
                  const formattedDate = formatDate(student.membershipValidUntil);
                  const whatsappHref = `https://wa.me/91${student.parentPhone}?text=${encodeURIComponent(
                    `Hi, reminder that ${student.fullName}'s badminton academy fee is due on ${formattedDate}. Please renew to continue uninterrupted.`
                  )}`;

                  return (
                    <tr key={student.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                        {student.regNo}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {student.fullName}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {student.parentPhone}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {formattedDate}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isOverdue
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {isOverdue ? "Overdue" : "Due Soon"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                        >
                          <MessageCircle className="h-4 w-4" />
                          Send Reminder
                        </a>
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
  );
}
