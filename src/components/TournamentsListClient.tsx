"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Plus, Trophy, Calendar, Users, ArrowRight, X } from "lucide-react";
import { createTournament } from "@/actions/tournaments";
import { formatDate, formatDateInputValue } from "@/lib/utils";

export interface TournamentSummary {
  id: string;
  title: string;
  format: string;
  entryFee: number;
  startDate: string;
  status: string;
  participantsCount: number;
  teamsCount: number;
}

export function TournamentsListClient({
  tournaments,
}: {
  tournaments: TournamentSummary[];
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createTournament(formData);
      setFeedback(res);
      if (res.success) {
        setModalOpen(false);
      }
    });
  }

  const defaultStart = formatDateInputValue(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Tournament Manager
          </h1>
          <p className="text-sm text-slate-500">
            Create SOLO or DUO tournaments, register players, and allocate
            teams.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFeedback(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4" />
          New Tournament
        </button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.success
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {tournaments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No tournaments created yet. Click &quot;New Tournament&quot; to get
          started.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {tournaments.map((t) => (
            <Link
              key={t.id}
              href={`/admin/tournaments/${t.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      t.status === "ONGOING"
                        ? "bg-emerald-100 text-emerald-800"
                        : t.status === "UPCOMING"
                          ? "bg-sky-100 text-sky-800"
                          : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {t.status}
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                    {t.format}
                  </span>
                </div>

                <h2 className="mt-3 flex items-center gap-2 text-base font-bold text-slate-900">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  {t.title}
                </h2>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                  <div>
                    <span className="block text-slate-400">Date</span>
                    <span className="mt-0.5 flex items-center gap-1 font-semibold text-slate-800">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      {formatDate(t.startDate)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Fee</span>
                    <span className="mt-0.5 block font-semibold text-slate-800">
                      ₹{t.entryFee}
                    </span>
                  </div>
                  <div>
                    <span className="block text-slate-400">Entries</span>
                    <span className="mt-0.5 flex items-center gap-1 font-semibold text-slate-800">
                      <Users className="h-3 w-3 text-slate-400" />
                      {t.participantsCount}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-emerald-600">
                <span>{t.teamsCount} Teams Allocated</span>
                <span className="inline-flex items-center gap-1 transition group-hover:translate-x-0.5">
                  Manage <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Tournament Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Create Tournament
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Tournament Title
                </label>
                <input
                  name="title"
                  required
                  placeholder="Summer Smash Open 2026"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Format
                  </label>
                  <select
                    name="format"
                    defaultValue="DUO"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="SOLO">SOLO (Singles)</option>
                    <option value="DUO">DUO (Doubles)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Entry Fee (₹)
                  </label>
                  <input
                    name="entryFee"
                    type="number"
                    min={0}
                    required
                    defaultValue={500}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Start Date
                </label>
                <input
                  name="startDate"
                  type="date"
                  required
                  defaultValue={defaultStart}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {isPending ? "Creating..." : "Create Tournament"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
