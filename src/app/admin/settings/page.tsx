import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getAdminSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/admin");
  }

  const [settings, staff] = await Promise.all([
    prisma.academySettings.findUnique({ where: { id: "default" } }),
    prisma.admin.findMany({
      orderBy: [{ role: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
      },
    }),
  ]);

  return (
    <SettingsClient
      settings={{
        smtpHost: settings?.smtpHost ?? "",
        smtpPort: settings?.smtpPort ?? 587,
        smtpSecure: settings?.smtpSecure ?? false,
        smtpUser: settings?.smtpUser ?? "",
        hasPassword: Boolean(settings?.smtpPass),
        fromEmail: settings?.fromEmail ?? "",
        adminNotifyEmail: settings?.adminNotifyEmail ?? "",
        eodCheckoutHour: settings?.eodCheckoutHour ?? 22,
      }}
      staff={staff}
    />
  );
}
