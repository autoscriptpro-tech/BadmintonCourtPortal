"use server";

import { prisma } from "@/lib/prisma";
import { getEndOfDay, getStartOfDay } from "@/lib/utils";

export interface PublicStudentLookupResult {
  found: boolean;
  error?: string;
  student?: {
    regNo: string;
    fullName: string;
    photoUrl: string | null;
    isActive: boolean;
    isInCourt: boolean;
    currentInTime: string | null;
    membershipValidUntil: string;
    feeStatus: "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "INACTIVE";
    courtTime: {
      dailyMinutes: number;
      monthlyMinutes: number;
      lifetimeMinutes: number;
    };
    recentAttendance: {
      id: string;
      scannedAt: string;
      checkOutAt: string | null;
      durationMinutes: number | null;
      scanStatus: string;
    }[];
  };
}

export async function lookupStudentByRegNo(
  regNoInput: string
): Promise<PublicStudentLookupResult> {
  const regNo = regNoInput.trim().toUpperCase();
  if (!regNo) {
    return {
      found: false,
      error: "Please enter a Registration Number (e.g., BC101).",
    };
  }

  const student = await prisma.student.findUnique({
    where: { regNo },
    select: {
      regNo: true,
      fullName: true,
      photoUrl: true,
      isActive: true,
      membershipValidUntil: true,
      attendanceLogs: {
        orderBy: { scannedAt: "desc" },
        select: {
          id: true,
          scannedAt: true,
          checkOutAt: true,
          durationMinutes: true,
          scanStatus: true,
        },
      },
    },
  });

  if (!student) {
    return {
      found: false,
      error: `No student found with registration number "${regNo}".`,
    };
  }

  const now = new Date();
  const startOfToday = getStartOfDay(now);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const validUntilEnd = getEndOfDay(student.membershipValidUntil);
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  let feeStatus: "ACTIVE" | "EXPIRING_SOON" | "EXPIRED" | "INACTIVE" = "ACTIVE";
  if (!student.isActive) {
    feeStatus = "INACTIVE";
  } else if (validUntilEnd < now) {
    feeStatus = "EXPIRED";
  } else if (validUntilEnd <= threeDaysFromNow) {
    feeStatus = "EXPIRING_SOON";
  }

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

  return {
    found: true,
    student: {
      regNo: student.regNo,
      fullName: student.fullName,
      photoUrl: student.photoUrl,
      isActive: student.isActive,
      isInCourt: Boolean(openTodayLog),
      currentInTime: openTodayLog ? openTodayLog.scannedAt.toISOString() : null,
      membershipValidUntil: student.membershipValidUntil.toISOString(),
      feeStatus,
      courtTime: {
        dailyMinutes,
        monthlyMinutes,
        lifetimeMinutes,
      },
      recentAttendance: student.attendanceLogs.slice(0, 10).map((log) => ({
        id: log.id,
        scannedAt: log.scannedAt.toISOString(),
        checkOutAt: log.checkOutAt ? log.checkOutAt.toISOString() : null,
        durationMinutes: log.durationMinutes,
        scanStatus: log.scanStatus,
      })),
    },
  };
}
