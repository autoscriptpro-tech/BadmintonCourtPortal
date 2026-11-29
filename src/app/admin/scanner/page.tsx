import { prisma } from "@/lib/prisma";
import { QrScannerClient } from "@/components/QrScannerClient";

export const dynamic = "force-dynamic";

export default async function AdminScannerPage() {
  const logs = await prisma.attendanceLog.findMany({
    orderBy: { scannedAt: "desc" },
    take: 20,
    include: {
      student: { select: { fullName: true, regNo: true } },
    },
  });

  const serialized = logs.map((l) => ({
    id: l.id,
    scannedAt: l.scannedAt.toISOString(),
    checkOutAt: l.checkOutAt ? l.checkOutAt.toISOString() : null,
    durationMinutes: l.durationMinutes,
    scanStatus: l.scanStatus,
    studentName: l.student.fullName,
    regNo: l.student.regNo,
  }));

  return <QrScannerClient recentScans={serialized} />;
}
