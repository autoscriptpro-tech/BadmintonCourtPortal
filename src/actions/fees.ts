"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export interface FeeActionResult {
  success: boolean;
  message: string;
}

export async function collectFeePayment(formData: FormData): Promise<FeeActionResult> {
  const session = await requireAdmin();

  const studentId = String(formData.get("studentId") ?? "");
  const amount = Number(formData.get("amount") ?? 0);
  const durationDays = Number(formData.get("durationDays") ?? 30);
  const paymentMode = String(formData.get("paymentMode") ?? "CASH");

  if (!studentId || !Number.isFinite(amount) || amount <= 0) {
    return { success: false, message: "Please select a student and enter a valid amount." };
  }

  if (durationDays !== 30 && durationDays !== 90) {
    return { success: false, message: "Duration must be 30 or 90 days." };
  }

  if (paymentMode !== "CASH" && paymentMode !== "UPI") {
    return { success: false, message: "Payment mode must be CASH or UPI." };
  }

  const student = await prisma.student.findUnique({ where: { id: studentId } });
  if (!student) {
    return { success: false, message: "Selected student not found." };
  }

  const now = new Date();
  const baseDate =
    student.membershipValidUntil > now ? student.membershipValidUntil : now;
  const newValidUntil = new Date(
    baseDate.getTime() + durationDays * 24 * 60 * 60 * 1000
  );

  await prisma.$transaction([
    prisma.feePayment.create({
      data: {
        studentId: student.id,
        amount: Math.round(amount),
        paymentMode,
        collectedByName: session.name,
        validUntil: newValidUntil,
      },
    }),
    prisma.student.update({
      where: { id: student.id },
      data: {
        membershipValidUntil: newValidUntil,
        isActive: true,
      },
    }),
  ]);

  revalidatePath("/admin/fees");
  revalidatePath("/admin/students");
  revalidatePath("/admin/defaulters");
  revalidatePath("/admin");

  return {
    success: true,
    message: `Recorded ₹${Math.round(amount)} (${paymentMode}) for ${student.fullName}. Extended by ${durationDays} days.`,
  };
}
