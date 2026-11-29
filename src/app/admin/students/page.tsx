import { prisma } from "@/lib/prisma";
import { StudentsManager } from "@/components/StudentsManager";
import { generateNextRegNo } from "@/actions/students";
import { getStartOfDay } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminStudentsPage() {
  const startOfToday = getStartOfDay(new Date());

  const [students, nextRegNo, insideCourtLogs] = await Promise.all([
    prisma.student.findMany({
      orderBy: { createdAt: "desc" },
    }),
    generateNextRegNo(),
    prisma.attendanceLog.findMany({
      where: {
        scannedAt: { gte: startOfToday },
        scanStatus: "SUCCESS",
        checkOutAt: null,
      },
      select: { studentId: true },
      distinct: ["studentId"],
    }),
  ]);

  const inCourtSet = new Set(insideCourtLogs.map((l) => l.studentId));

  const serialized = students.map((s) => ({
    id: s.id,
    regNo: s.regNo,
    fullName: s.fullName,
    email: s.email,
    photoUrl: s.photoUrl,
    parentPhone: s.parentPhone,
    isActive: s.isActive,
    membershipValidUntil: s.membershipValidUntil.toISOString(),
    isInCourt: inCourtSet.has(s.id),
  }));

  return <StudentsManager students={serialized} nextRegNo={nextRegNo} />;
}
