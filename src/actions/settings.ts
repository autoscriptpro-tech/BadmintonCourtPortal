"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireFullAdmin } from "@/lib/auth";
import { sendEmail } from "@/lib/mailer";
import { runEodAutoCheckout } from "@/lib/eod";

export interface SettingsActionResult {
  success: boolean;
  message: string;
}

export async function saveEmailSettings(
  formData: FormData
): Promise<SettingsActionResult> {
  await requireFullAdmin();

  const gmailAddress = String(formData.get("smtpUser") ?? "").trim();
  const smtpHost =
    String(formData.get("smtpHost") ?? "").trim() || "smtp.gmail.com";
  const smtpPort = Number(formData.get("smtpPort") ?? 587) || 587;
  const smtpSecure = smtpPort === 465;
  const smtpUser = gmailAddress || null;
  const smtpPassInput = String(formData.get("smtpPass") ?? "")
    .replace(/\s+/g, "")
    .trim();
  const fromEmail =
    String(formData.get("fromEmail") ?? "").trim() || smtpUser;
  const adminNotifyEmail =
    String(formData.get("adminNotifyEmail") ?? "").trim() || smtpUser;
  const eodCheckoutHour = Math.min(
    23,
    Math.max(0, Number(formData.get("eodCheckoutHour") ?? 22))
  );

  const existing = await prisma.academySettings.findUnique({
    where: { id: "default" },
  });

  await prisma.academySettings.upsert({
    where: { id: "default" },
    create: {
      id: "default",
      smtpHost,
      smtpPort,
      smtpSecure,
      smtpUser,
      smtpPass: smtpPassInput || null,
      fromEmail,
      adminNotifyEmail,
      eodCheckoutHour,
    },
    update: {
      smtpHost,
      smtpPort,
      smtpSecure,
      smtpUser,
      smtpPass: smtpPassInput ? smtpPassInput : existing?.smtpPass ?? null,
      fromEmail,
      adminNotifyEmail,
      eodCheckoutHour,
    },
  });

  revalidatePath("/admin/settings");
  return { success: true, message: "Gmail SMTP & EOD settings saved." };
}

export async function sendTestEmailAction(
  formData: FormData
): Promise<SettingsActionResult> {
  const session = await requireFullAdmin();
  const settings = await prisma.academySettings.findUnique({
    where: { id: "default" },
  });
  const target =
    String(formData.get("testTo") ?? "").trim() ||
    settings?.adminNotifyEmail ||
    settings?.smtpUser ||
    session.email;

  const res = await sendEmail({
    to: target,
    subject: "Mount Carmel Badminton — Test Email",
    text: "Your Gmail SMTP email configuration is working properly!",
  });

  if (!res.sent) {
    return {
      success: false,
      message: res.error || "Failed to send test email.",
    };
  }
  return { success: true, message: `Test email sent to ${target}.` };
}

export async function triggerEodCheckoutNow(): Promise<SettingsActionResult> {
  await requireFullAdmin();

  const summary = await runEodAutoCheckout(true);
  revalidatePath("/admin/scanner");
  revalidatePath("/admin");
  revalidatePath("/admin/students");
  revalidatePath("/");
  revalidatePath("/court");

  if (summary.checkedOutCount === 0) {
    return {
      success: true,
      message: "No open check-ins found to auto check-out.",
    };
  }

  return {
    success: true,
    message: `Auto checked out ${summary.checkedOutCount} student(s). Parent emails sent: ${summary.parentEmailsSent}. Admin notified: ${summary.adminEmailSent ? "Yes" : "No"}${summary.emailError ? ` (${summary.emailError})` : ""}.`,
  };
}

export async function createCourtIncharge(
  formData: FormData
): Promise<SettingsActionResult> {
  await requireFullAdmin();

  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "")
    .trim()
    .toLowerCase();
  const emailInput = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!name || !username || password.length < 4) {
    return {
      success: false,
      message: "Name, username, and password (min 4 chars) are required.",
    };
  }

  const email = emailInput || `${username}@incharge.local`;

  const duplicate = await prisma.admin.findFirst({
    where: {
      OR: [{ username }, { email }],
    },
  });
  if (duplicate) {
    return {
      success: false,
      message: "Username or email is already in use.",
    };
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  await prisma.admin.create({
    data: {
      name,
      username,
      email,
      password: hashedPassword,
      role: "INCHARGE",
    },
  });

  revalidatePath("/admin/settings");
  return {
    success: true,
    message: `Created Court Incharge account "${username}" (${name}).`,
  };
}

export async function deleteCourtIncharge(
  id: string
): Promise<SettingsActionResult> {
  const session = await requireFullAdmin();

  if (id === session.sub) {
    return { success: false, message: "You cannot delete your own account." };
  }

  const target = await prisma.admin.findUnique({ where: { id } });
  if (!target || target.role !== "INCHARGE") {
    return {
      success: false,
      message: "Only Court Incharge accounts can be removed here.",
    };
  }

  await prisma.admin.delete({ where: { id } });

  revalidatePath("/admin/settings");
  return {
    success: true,
    message: `Removed Court Incharge "${target.username || target.name}".`,
  };
}
