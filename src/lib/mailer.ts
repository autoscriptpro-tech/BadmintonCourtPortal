import nodemailer from "nodemailer";
import { prisma } from "@/lib/prisma";

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export async function sendEmail(
  input: SendEmailInput
): Promise<{ sent: boolean; error?: string }> {
  const settings = await prisma.academySettings.findUnique({
    where: { id: "default" },
  });

  if (
    !settings ||
    !settings.smtpHost ||
    !settings.smtpUser ||
    !settings.smtpPass
  ) {
    return {
      sent: false,
      error: "SMTP settings are not configured yet in Admin Settings.",
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: settings.smtpHost,
      port: settings.smtpPort || 587,
      secure: settings.smtpSecure,
      auth: {
        user: settings.smtpUser,
        pass: settings.smtpPass,
      },
    });

    const fromAddress =
      settings.fromEmail || `"Mount Carmel Badminton" <${settings.smtpUser}>`;

    await transporter.sendMail({
      from: fromAddress,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });

    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Failed to send email.",
    };
  }
}
