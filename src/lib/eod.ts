import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/mailer";
import { formatDateTime, formatDuration, getStartOfDay } from "@/lib/utils";

export interface EodCheckoutSummary {
  checkedOutCount: number;
  parentEmailsSent: number;
  adminEmailSent: boolean;
  emailError?: string;
  details: {
    regNo: string;
    fullName: string;
    inTime: string;
    outTime: string;
    durationMinutes: number;
  }[];
}

export async function runEodAutoCheckout(
  includeToday = true
): Promise<EodCheckoutSummary> {
  const now = new Date();
  const startOfToday = getStartOfDay(now);

  const settings = await prisma.academySettings.findUnique({
    where: { id: "default" },
  });
  const eodHour = settings?.eodCheckoutHour ?? 22;

  const openLogs = await prisma.attendanceLog.findMany({
    where: {
      scanStatus: "SUCCESS",
      checkOutAt: null,
      ...(includeToday ? {} : { scannedAt: { lt: startOfToday } }),
    },
    include: {
      student: {
        select: {
          id: true,
          regNo: true,
          fullName: true,
          email: true,
        },
      },
    },
    orderBy: { scannedAt: "asc" },
  });

  if (openLogs.length === 0) {
    return {
      checkedOutCount: 0,
      parentEmailsSent: 0,
      adminEmailSent: false,
      details: [],
    };
  }

  let parentEmailsSent = 0;
  let lastEmailError: string | undefined;
  const details: EodCheckoutSummary["details"] = [];

  for (const log of openLogs) {
    const eodTarget = new Date(log.scannedAt);
    eodTarget.setHours(eodHour, 0, 0, 0);
    // If scanned after eodHour or eodTarget is in the future, use now
    const checkoutTime =
      eodTarget > log.scannedAt && eodTarget <= now ? eodTarget : now;

    const durationMinutes = Math.max(
      1,
      Math.round((checkoutTime.getTime() - log.scannedAt.getTime()) / 60000)
    );

    await prisma.attendanceLog.update({
      where: { id: log.id },
      data: {
        checkOutAt: checkoutTime,
        durationMinutes,
      },
    });

    details.push({
      regNo: log.student.regNo,
      fullName: log.student.fullName,
      inTime: formatDateTime(log.scannedAt),
      outTime: formatDateTime(checkoutTime),
      durationMinutes,
    });

    if (log.student.email) {
      const res = await sendEmail({
        to: log.student.email,
        subject: `Mount Carmel Badminton: Auto Check-Out Notice (${log.student.regNo})`,
        text: `Hi,\n\n${log.student.fullName} (${log.student.regNo}) did not scan out before End of Day and was automatically checked out.\n\nCheck-In: ${formatDateTime(log.scannedAt)}\nAuto Check-Out: ${formatDateTime(checkoutTime)}\nCourt Duration: ${formatDuration(durationMinutes)}\n\nThank you,\nMount Carmel Badminton Academy`,
      });
      if (res.sent) {
        parentEmailsSent += 1;
      } else if (res.error) {
        lastEmailError = res.error;
      }
    }
  }

  let adminRecipient = settings?.adminNotifyEmail;
  if (!adminRecipient) {
    const primaryAdmin = await prisma.admin.findFirst({
      where: { role: "ADMIN" },
      select: { email: true },
    });
    adminRecipient = primaryAdmin?.email ?? null;
  }

  let adminEmailSent = false;
  if (adminRecipient) {
    const lines = details
      .map(
        (d) =>
          `- ${d.fullName} (${d.regNo}) | In: ${d.inTime} | Auto-Out: ${d.outTime} (${formatDuration(d.durationMinutes)})`
      )
      .join("\n");

    const res = await sendEmail({
      to: adminRecipient,
      subject: `EOD Auto Check-Out Report (${details.length} student${details.length > 1 ? "s" : ""})`,
      text: `The following student(s) did not check out by EOD and were automatically checked out:\n\n${lines}\n\nParent emails sent: ${parentEmailsSent}`,
    });
    adminEmailSent = res.sent;
    if (!res.sent && res.error) {
      lastEmailError = res.error;
    }
  }

  return {
    checkedOutCount: details.length,
    parentEmailsSent,
    adminEmailSent,
    emailError: lastEmailError,
    details,
  };
}
