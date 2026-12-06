"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  clearAdminSessionCookie,
  setAdminSessionCookie,
  signAdminToken,
} from "@/lib/auth";

export interface LoginState {
  error?: string;
}

export async function loginAdmin(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const identifier = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const nextPath = String(formData.get("next") ?? "/admin");

  if (!identifier || !password) {
    return { error: "Please enter both email/username and password." };
  }

  const admin = await prisma.admin.findFirst({
    where: {
      OR: [{ email: identifier }, { username: identifier }],
    },
  });

  if (!admin) {
    return { error: "Invalid credentials." };
  }

  const isValid = await bcrypt.compare(password, admin.password);
  if (!isValid) {
    return { error: "Invalid credentials." };
  }

  const token = await signAdminToken({
    sub: admin.id,
    email: admin.email,
    name: admin.name,
    role: admin.role === "INCHARGE" ? "INCHARGE" : "ADMIN",
  });

  await setAdminSessionCookie(token);

  const safeRedirect = nextPath.startsWith("/admin") ? nextPath : "/admin";
  redirect(safeRedirect);
}

export async function logoutAdmin(): Promise<void> {
  await clearAdminSessionCookie();
  redirect("/admin/login");
}
