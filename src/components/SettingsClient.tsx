"use client";

import { useState, useTransition } from "react";
import {
  Mail,
  Send,
  Clock,
  UserPlus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  Save,
} from "lucide-react";
import {
  saveEmailSettings,
  sendTestEmailAction,
  triggerEodCheckoutNow,
  createCourtIncharge,
  deleteCourtIncharge,
} from "@/actions/settings";

export interface SettingsData {
  smtpHost: string;
  smtpPort: number;
  smtpSecure: boolean;
  smtpUser: string;
  hasPassword: boolean;
  fromEmail: string;
  adminNotifyEmail: string;
  eodCheckoutHour: number;
}

export interface StaffAccountRow {
  id: string;
  name: string;
  email: string;
  username: string | null;
  role: string;
}

export function SettingsClient({
  settings,
  staff,
}: {
  settings: SettingsData;
  staff: StaffAccountRow[];
}) {
  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [testTo, setTestTo] = useState("");
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Academy Settings &amp; Staff Access
        </h1>
        <p className="text-sm text-blue-200/80">
          Configure SMTP email notifications, EOD auto-checkout, and Court
          Incharge accounts.
        </p>
      </div>

      {feedback && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.success
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* SMTP Email & EOD Settings */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Email (SMTP) &amp; EOD Auto-Checkout
              </h2>
              <p className="text-xs text-slate-500">
                Used to notify parents &amp; admin when students miss check-out
                at End of Day.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              startTransition(async () => {
                const res = await saveEmailSettings(fd);
                setFeedback(res);
              });
            }}
            className="space-y-4"
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  SMTP Host
                </label>
                <input
                  name="smtpHost"
                  defaultValue={settings.smtpHost}
                  placeholder="smtp.gmail.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Port
                </label>
                <input
                  name="smtpPort"
                  type="number"
                  defaultValue={settings.smtpPort}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  SMTP Username / Email
                </label>
                <input
                  name="smtpUser"
                  defaultValue={settings.smtpUser}
                  placeholder="academy@gmail.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  SMTP Password / App Password
                </label>
                <input
                  name="smtpPass"
                  type="password"
                  placeholder={
                    settings.hasPassword
                      ? "•••••••• (leave blank to keep)"
                      : "Enter App Password"
                  }
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  From Email
                </label>
                <input
                  name="fromEmail"
                  defaultValue={settings.fromEmail}
                  placeholder="Mount Carmel <academy@gmail.com>"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Admin Notification Email
                </label>
                <input
                  name="adminNotifyEmail"
                  type="email"
                  defaultValue={settings.adminNotifyEmail}
                  placeholder="admin@academy.com"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  name="smtpSecure"
                  defaultChecked={settings.smtpSecure}
                  className="h-4 w-4 rounded border-slate-300 text-orange-600"
                />
                Use SSL/TLS (Port 465)
              </label>

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  EOD Hour (0–23):
                </label>
                <input
                  name="eodCheckoutHour"
                  type="number"
                  min={0}
                  max={23}
                  defaultValue={settings.eodCheckoutHour}
                  className="w-16 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-center text-sm font-semibold"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {isPending ? "Saving..." : "Save Email & EOD Settings"}
            </button>
          </form>

          {/* Test Email & Manual EOD Trigger */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  const res = await sendTestEmailAction(fd);
                  setFeedback(res);
                });
              }}
              className="flex flex-col gap-2 sm:flex-row"
            >
              <input
                name="testTo"
                type="email"
                value={testTo}
                onChange={(e) => setTestTo(e.target.value)}
                placeholder="Send test email to..."
                className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5 text-orange-600" />
                Send Test
              </button>
            </form>

            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  const res = await triggerEodCheckoutNow();
                  setFeedback(res);
                })
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b1f44] py-2.5 text-xs font-semibold text-white hover:bg-[#12306b] disabled:opacity-60"
            >
              <Clock className="h-4 w-4 text-orange-400" />
              Run EOD Auto Check-Out &amp; Send Notifications Now
            </button>
          </div>
        </div>

        {/* Court Incharge Accounts */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Court Incharge Accounts
              </h2>
              <p className="text-xs text-slate-500">
                Create username &amp; password for staff who mark attendance and
                collect fees.
              </p>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const fd = new FormData(form);
              startTransition(async () => {
                const res = await createCourtIncharge(fd);
                setFeedback(res);
                if (res.success) form.reset();
              });
            }}
            className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Full Name
                </label>
                <input
                  name="name"
                  required
                  placeholder="Ravi Kumar"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Username
                </label>
                <input
                  name="username"
                  required
                  placeholder="ravi_incharge"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm lowercase focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Email (Optional)
                </label>
                <input
                  name="email"
                  type="email"
                  placeholder="ravi@academy.com"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Password
                </label>
                <input
                  name="password"
                  type="password"
                  required
                  minLength={4}
                  placeholder="Min 4 characters"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {isPending ? "Creating..." : "Create Court Incharge"}
            </button>
          </form>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {staff.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between px-4 py-3 text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {member.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        member.role === "ADMIN"
                          ? "bg-[#0b1f44] text-orange-400"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {member.role === "ADMIN" ? "Admin" : "Court Incharge"}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {member.username ? `@${member.username} • ` : ""}
                    {member.email}
                  </p>
                </div>

                {member.role === "INCHARGE" && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await deleteCourtIncharge(member.id);
                        setFeedback(res);
                      })
                    }
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Remove Court Incharge"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
