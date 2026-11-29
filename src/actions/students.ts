"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export interface ActionResult {
  success: boolean;
  message: string;
}

export async function generateNextRegNo(): Promise<string> {
  const students = await prisma.student.findMany({
    select: { regNo: true },
  });
  let maxNum = 100;
  for (const s of students) {
    const match = /^BC(\d+)$/i.exec(s.regNo.trim());
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `BC${maxNum + 1}`;
}

export async function createStudent(formData: FormData): Promise<ActionResult> {
  await requireAdmin();

  const rawRegNo = String(formData.get("regNo") ?? "").trim().toUpperCase();
  const regNo = rawRegNo && rawRegNo !== "AUTO" ? rawRegNo : await generateNextRegNo();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const emailRaw = String(formData.get("email") ?? "").trim().toLowerCase();
  const email = emailRaw || null;
  const photoRaw = String(formData.get("photoUrl") ?? "").trim();
  const photoUrl = photoRaw || null;
  const parentPhone = String(formData.get("parentPhone") ?? "").replace(/\D/g, "").slice(-10);
  const validUntilStr = String(formData.get("membershipValidUntil") ?? "");
  const isActive = formData.get("isActive") === "true" || formData.get("isActive") === "on";

  if (!regNo || !fullName || parentPhone.length !== 10 || !validUntilStr) {
    return {
      success: false,
      message: "Reg No, Full Name, 10-digit Parent Phone, and Validity Date are required.",
    };
  }

  const existing = await prisma.student.findUnique({ where: { regNo } });
  if (existing) {
    return { success: false, message: `Registration No ${regNo} already exists.` };
  }

  await prisma.student.create({
    data: {
      regNo,
      fullName,
      email,
      photoUrl,
      parentPhone,
      isActive,
      membershipValidUntil: new Date(`${validUntilStr}T23:59:59`),
    },
  });

  revalidatePath("/admin/students");
  revalidatePath("/admin");
  revalidatePath("/admin/defaulters");
  return { success: true, message: `Enrolled ${fullName} (${regNo}).` };
}

export async function updateStudent(formData: FormData): Promise<ActionResult> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const regNo = String(formData.get("regNo") ?? "").trim().toUpperCase();
  const fullName = String(formData.get("fullName") ?? "").trim();
  const emailRaw = String(formData.get("email") ?? "").trim().toLowerCase();
  const email = emailRaw || null;
  const photoRaw = String(formData.get("photoUrl") ?? "").trim();
  const photoUrl = photoRaw || null;
  const parentPhone = String(formData.get("parentPhone") ?? "").replace(/\D/g, "").slice(-10);
  const validUntilStr = String(formData.get("membershipValidUntil") ?? "");
  const isActive = formData.get("isActive") === "true" || formData.get("isActive") === "on";

  if (!id || !regNo || !fullName || parentPhone.length !== 10 || !validUntilStr) {
    return {
      success: false,
      message: "All fields including a 10-digit parent phone are required.",
    };
  }

  const duplicate = await prisma.student.findFirst({
    where: { regNo, NOT: { id } },
  });
  if (duplicate) {
    return { success: false, message: `Registration No ${regNo} is already used by another student.` };
  }

  await prisma.student.update({
    where: { id },
    data: {
      regNo,
      fullName,
      email,
      photoUrl,
      parentPhone,
      isActive,
      membershipValidUntil: new Date(`${validUntilStr}T23:59:59`),
    },
  });

  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${id}`);
  revalidatePath("/admin");
  revalidatePath("/admin/defaulters");
  return { success: true, message: `Updated ${fullName} (${regNo}).` };
}

export async function toggleStudentActive(
  id: string,
  nextActive: boolean
): Promise<ActionResult> {
  await requireAdmin();

  await prisma.student.update({
    where: { id },
    data: { isActive: nextActive },
  });

  revalidatePath("/admin/students");
  revalidatePath(`/admin/students/${id}`);
  revalidatePath("/admin");
  revalidatePath("/admin/defaulters");
  return {
    success: true,
    message: `Student marked as ${nextActive ? "Active" : "Inactive"}.`,
  };
}
