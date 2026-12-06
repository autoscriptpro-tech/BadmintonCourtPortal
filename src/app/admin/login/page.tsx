"use client";

import { useFormState, useFormStatus } from "react-dom";
import Link from "next/link";
import { Lock, Mail, ArrowLeft } from "lucide-react";
import { loginAdmin, type LoginState } from "@/actions/auth";

const initialState: LoginState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-700 disabled:opacity-60"
    >
      {pending ? "Signing in..." : "Sign In to Admin Portal"}
    </button>
  );
}

export default function AdminLoginPage({
  searchParams,
}: {
  searchParams: { next?: string };
}) {
  const [state, formAction] = useFormState(loginAdmin, initialState);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-transparent px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-blue-900/60 bg-white shadow-xl">
        <div className="bg-[#10295a] px-7 py-6 text-center">
          <img
            src="/logo.jpeg"
            alt="Mount Carmel Badminton"
            className="mx-auto mb-3 h-20 w-32 rounded-xl object-cover shadow-sm ring-1 ring-white/20"
          />
          <h1 className="text-xl font-bold text-white">Admin Portal Login</h1>
          <p className="mt-1 text-xs text-blue-200">
            Mount Carmel Badminton Academy • Court Management
          </p>
        </div>

        <div className="p-7">
          {state.error && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
              {state.error}
            </div>
          )}

          <form action={formAction} className="space-y-4">
            <input
              type="hidden"
              name="next"
              value={searchParams?.next || "/admin"}
            />

            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Email or Username
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="text"
                  required
                  autoComplete="username"
                  placeholder="admin@academy.com or username"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>
            </div>

            <SubmitButton />
          </form>

          <div className="mt-6 border-t border-slate-100 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-orange-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Open Parent Portal
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
