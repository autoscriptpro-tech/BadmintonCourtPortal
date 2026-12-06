import { Clock, User, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getAcademyWhatsAppUrl, getStartOfDay } from "@/lib/utils";
import { ParentHeader } from "@/components/ParentHeader";

export const dynamic = "force-dynamic";

export default async function ParentLiveCourtPage() {
  const academyName =
    process.env.NEXT_PUBLIC_ACADEMY_NAME || "Mount Carmel Badminton Academy";
  const whatsappUrl = getAcademyWhatsAppUrl();
  const startOfToday = getStartOfDay(new Date());

  const insideCourtLogs = await prisma.attendanceLog.findMany({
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
          photoUrl: true,
        },
      },
    },
  });

  const seenStudentIds = new Set<string>();
  const insideCourtStudents: {
    id: string;
    regNo: string;
    fullName: string;
    photoUrl: string | null;
    inTime: Date;
  }[] = [];

  for (const log of insideCourtLogs) {
    if (!seenStudentIds.has(log.student.id)) {
      seenStudentIds.add(log.student.id);
      insideCourtStudents.push({
        id: log.student.id,
        regNo: log.student.regNo,
        fullName: log.student.fullName,
        photoUrl: log.student.photoUrl,
        inTime: log.scannedAt,
      });
    }
  }

  return (
    <div className="min-h-screen bg-transparent">
      <ParentHeader
        academyName={academyName}
        whatsappUrl={whatsappUrl}
        insideCourtCount={insideCourtStudents.length}
      />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Students Currently Inside Court ({insideCourtStudents.length})
              </h1>
              <p className="text-xs text-slate-500">
                Live list of players checked into the court today who have not
                checked out yet.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            <span className="h-2 w-2 rounded-full bg-emerald-600" />
            Live
          </span>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-sm">
          {insideCourtStudents.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
              No students are currently checked into the court.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {insideCourtStudents.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {s.photoUrl ? (
                      <img
                        src={s.photoUrl}
                        alt={s.fullName}
                        className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-orange-500/30"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {s.fullName}
                      </p>
                      <span className="inline-block rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-400">
                        {s.regNo}
                      </span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="flex items-center justify-end gap-1 text-[11px] font-semibold text-emerald-700">
                      <Clock className="h-3 w-3" />
                      In
                    </span>
                    <span className="text-xs font-medium text-slate-700">
                      {s.inTime.toLocaleTimeString("en-IN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
