"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { formatDuration, getEndOfDay, getStartOfDay } from "@/lib/utils";

export interface ScanResult {
  status: "SUCCESS" | "EXPIRED" | "INACTIVE" | "NOT_FOUND";
  direction?: "IN" | "OUT";
  regNo: string;
  studentName?: string;
  validUntil?: string;
  durationMinutes?: number;
  message: string;
  scannedAt: string;
}

export async function recordAttendanceScan(
  rawCode: string,
  mode: "AUTO" | "IN" | "OUT" = "AUTO"
): Promise<ScanResult> {
  await requireAdmin();

  const regNo = rawCode.trim().toUpperCase();
  const now = new Date();

  if (!regNo) {
    return {
      status: "NOT_FOUND",
      regNo: "",
      message: "Empty QR code or registration number.",
      scannedAt: now.toISOString(),
    };
  }

  const student = await prisma.student.findUnique({
    where: { regNo },
  });

  if (!student) {
    return {
      status: "NOT_FOUND",
      regNo,
      message: `Student "${regNo}" not found in the academy registry.`,
      scannedAt: now.toISOString(),
    };
  }

  if (!student.isActive) {
    await prisma.attendanceLog.create({
      data: {
        studentId: student.id,
        scanStatus: "INACTIVE",
        scannedAt: now,
      },
    });
    revalidatePath("/admin/scanner");
    revalidatePath("/admin");
    return {
      status: "INACTIVE",
      regNo: student.regNo,
      studentName: student.fullName,
      validUntil: student.membershipValidUntil.toISOString(),
      message: `${student.fullName} (${student.regNo}) is currently marked INACTIVE.`,
      scannedAt: now.toISOString(),
    };
  }

  if (getEndOfDay(student.membershipValidUntil) < now) {
    await prisma.attendanceLog.create({
      data: {
        studentId: student.id,
        scanStatus: "EXPIRED",
        scannedAt: now,
      },
    });
    revalidatePath("/admin/scanner");
    revalidatePath("/admin");
    return {
      status: "EXPIRED",
      regNo: student.regNo,
      studentName: student.fullName,
      validUntil: student.membershipValidUntil.toISOString(),
      message: `${student.fullName}'s (${student.regNo}) membership fee has EXPIRED.`,
      scannedAt: now.toISOString(),
    };
  }

  const startOfToday = getStartOfDay(now);
  const openSession = await prisma.attendanceLog.findFirst({
    where: {
      studentId: student.id,
      scanStatus: "SUCCESS",
      checkOutAt: null,
      scannedAt: { gte: startOfToday },
    },
    orderBy: { scannedAt: "desc" },
  });

  if ((mode === "AUTO" && openSession) || mode === "OUT") {
    if (!openSession) {
      return {
        status: "INACTIVE",
        direction: "OUT",
        regNo: student.regNo,
        studentName: student.fullName,
        validUntil: student.membershipValidUntil.toISOString(),
        message: `${student.fullName} (${student.regNo}) has no active check-in today to check out.`,
        scannedAt: now.toISOString(),
      };
    }

    const durationMinutes = Math.max(
      1,
      Math.round((now.getTime() - openSession.scannedAt.getTime()) / 60000)
    );

    await prisma.attendanceLog.update({
      where: { id: openSession.id },
      data: {
        checkOutAt: now,
        durationMinutes,
      },
    });

    revalidatePath("/admin/scanner");
    revalidatePath(`/admin/students/${student.id}`);
    revalidatePath("/admin");

    return {
      status: "SUCCESS",
      direction: "OUT",
      regNo: student.regNo,
      studentName: student.fullName,
      validUntil: student.membershipValidUntil.toISOString(),
      durationMinutes,
      message: `Checked OUT: ${student.fullName} • Court Time: ${formatDuration(durationMinutes)}`,
      scannedAt: now.toISOString(),
    };
  }

  await prisma.attendanceLog.create({
    data: {
      studentId: student.id,
      scanStatus: "SUCCESS",
      scannedAt: now,
      checkOutAt: null,
    },
  });

  revalidatePath("/admin/scanner");
  revalidatePath(`/admin/students/${student.id}`);
  revalidatePath("/admin");

  return {
    status: "SUCCESS",
    direction: "IN",
    regNo: student.regNo,
    studentName: student.fullName,
    validUntil: student.membershipValidUntil.toISOString(),
    message: `Checked IN: ${student.fullName}! Membership is active.`,
    scannedAt: now.toISOString(),
  };
}

export async function manualCheckOut(logId: string): Promise<{
  success: boolean;
  message: string;
}> {
  await requireAdmin();

  const log = await prisma.attendanceLog.findUnique({
    where: { id: logId },
    include: { student: { select: { id: true, fullName: true } } },
  });

  if (!log || log.checkOutAt) {
    return { success: false, message: "Session already checked out or not found." };
  }

  const now = new Date();
  const durationMinutes = Math.max(
    1,
    Math.round((now.getTime() - log.scannedAt.getTime()) / 60000)
  );

  await prisma.attendanceLog.update({
    where: { id: logId },
    data: {
      checkOutAt: now,
      durationMinutes,
    },
  });

  revalidatePath("/admin/scanner");
  revalidatePath(`/admin/students/${log.student.id}`);
  revalidatePath("/admin");

  return {
    success: true,
    message: `Checked out ${log.student.fullName} (${formatDuration(durationMinutes)}).`,
  };
}
