import { getAdminSession } from "@/lib/auth";
import { AdminShell } from "@/components/AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  if (!session) {
    return <>{children}</>;
  }

  return (
    <AdminShell
      adminName={session.name}
      adminEmail={session.email}
      adminRole={session.role}
    >
      {children}
    </AdminShell>
  );
}
