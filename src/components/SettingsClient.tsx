"use client";

import { useState, useTransition } from "react";
import {
  Mail,
  Clock,
  UserPlus,
  Trash2,
  CheckCircle2,
  ShieldCheck,
  X,
  ExternalLink,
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
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isEmailConfigured = Boolean(settings.smtpUser && settings.hasPassword);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">
          Academy Settings &amp; Staff Access
        </h1>
        <p className="text-sm text-blue-200/80">
          Configure Gmail SMTP alerts, EOD auto check-out, and Court Incharge
          accounts.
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

      {/* Email Alerts & EOD Auto Check-Out Bar (Matches Reference) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                EOD Auto Check-Out &amp; Email Alerts
              </h2>
              <p className="text-xs text-slate-500">
                Automated daily check-out at {settings.eodCheckoutHour}:00 &amp;
                parent/admin email notifications via Gmail SMTP.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                isEmailConfigured
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-700"
              }`}
            >
              {isEmailConfigured
                ? `Email Alerts: Configured (${settings.smtpUser})`
                : "Email Alerts: Not Configured"}
            </span>

            <button
              type="button"
              onClick={() => setEmailModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              <Mail className="h-3.5 w-3.5 text-indigo-600" />
              Configure Email
            </button>

            <button
              type="button"
              disabled={isPending || !isEmailConfigured}
              onClick={() =>
                startTransition(async () => {
                  const fd = new FormData();
                  fd.set(
                    "testTo",
                    settings.adminNotifyEmail || settings.smtpUser
                  );
                  const res = await sendTestEmailAction(fd);
                  setFeedback(res);
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
            >
              <Mail className="h-3.5 w-3.5" />
              Send Test Email
            </button>

            <button
              type="button"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  const res = await triggerEodCheckoutNow();
                  setFeedback(res);
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b1f44] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#12306b] disabled:opacity-60"
            >
              <Clock className="h-3.5 w-3.5 text-orange-400" />
              Run EOD Now
            </button>
          </div>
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
          className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-5"
        >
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
              placeholder="Min 4 chars"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {isPending ? "Creating..." : "Create Staff"}
            </button>
          </div>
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

      {/* Configure Email Alerts (Gmail SMTP) Modal — Matches Reference */}
      {emailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1f44]/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Configure Email Alerts (Gmail SMTP)
                  </h3>
                  <p className="text-xs text-slate-500">
                    100% free using a Google App Password.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmailModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  const res = await saveEmailSettings(fd);
                  setFeedback(res);
                  if (res.success) setEmailModalOpen(false);
                });
              }}
              className="space-y-4"
            >
              <input type="hidden" name="smtpHost" value="smtp.gmail.com" />
              <input type="hidden" name="smtpPort" value="587" />

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Gmail Address
                </label>
                <input
                  name="smtpUser"
                  type="email"
                  required
                  defaultValue={settings.smtpUser}
                  placeholder="your.academy@gmail.com"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Google App Password
                  </label>
                  <a
                    href="https://myaccount.google.com/apppasswords"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Get App Password
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <input
                  name="smtpPass"
                  type="password"
                  required={!settings.hasPassword}
                  placeholder={
                    settings.hasPassword
                      ? "•••••••••••••••• (leave blank to keep)"
                      : "16-character Google App Password"
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Admin Alert Email
                  </label>
                  <input
                    name="adminNotifyEmail"
                    type="email"
                    defaultValue={settings.adminNotifyEmail}
                    placeholder="admin@academy.com"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600">
                    EOD Hour
                  </label>
                  <input
                    name="eodCheckoutHour"
                    type="number"
                    min={0}
                    max={23}
                    defaultValue={settings.eodCheckoutHour}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEmailModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  {isPending ? "Saving..." : "Save Configuration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
