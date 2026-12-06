"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import QRCode from "react-qr-code";
import {
  ArrowLeft,
  UserPlus,
  Shuffle,
  Trash2,
  CheckCircle2,
  Users,
  Search,
  Pencil,
  X,
  QrCode,
  ClipboardCheck,
  Printer,
  Swords,
  Trophy,
  Calculator,
  Award,
} from "lucide-react";
import {
  registerParticipant,
  updateParticipant,
  deleteParticipant,
  markParticipantPaid,
  createDuoTeam,
  updateTournamentTeam,
  randomlyPairRemaining,
  deleteTournamentTeam,
  updateTournamentStatus,
  updateTournamentDetails,
  recordTournamentAttendance,
  updateTournamentAttendanceLog,
  deleteTournamentAttendanceLog,
  createTournamentMatch,
  autoPairRoundMatches,
  updateTournamentMatch,
  deleteTournamentMatch,
  calculateTournamentStandings,
  updateTournamentStandings,
} from "@/actions/tournaments";
import { formatDate, formatDateInputValue, formatDateTime } from "@/lib/utils";
import { TournamentQrScanner } from "@/components/TournamentQrScanner";

export interface AcademyStudentOption {
  id: string;
  regNo: string;
  fullName: string;
  parentPhone: string;
}

export interface ParticipantItem {
  id: string;
  participantCode: string;
  studentId: string | null;
  fullName: string;
  phone: string;
  feePaid: boolean;
  paymentMode: string | null;
}

export interface TeamItem {
  id: string;
  teamName: string;
  player1Id: string;
  player1Name: string;
  player2Id: string | null;
  player2Name: string | null;
}

export interface TournamentAttendanceLogItem {
  id: string;
  participantCode: string;
  fullName: string;
  phone: string;
  isAcademy: boolean;
  status: string;
  info: string | null;
  loggedAt: string;
}

export interface TournamentMatchItem {
  id: string;
  roundNumber: number;
  roundName: string;
  team1Id: string;
  team1Name: string;
  team2Id: string;
  team2Name: string;
  team1Score: number | null;
  team2Score: number | null;
  winnerTeamId: string | null;
  winnerTeamName: string | null;
  status: string;
}

export interface TournamentDetailData {
  id: string;
  title: string;
  format: string;
  entryFee: number;
  startDate: string;
  status: string;
  winnerTeamId: string | null;
  runnerUpTeamId: string | null;
  participants: ParticipantItem[];
  teams: TeamItem[];
  attendanceLogs: TournamentAttendanceLogItem[];
  matches: TournamentMatchItem[];
}

type TabKey = "participants" | "pairing" | "attendance" | "results";

export function TournamentDetailClient({
  tournament,
  students,
}: {
  tournament: TournamentDetailData;
  students: AcademyStudentOption[];
}) {
  const isUpcoming = tournament.status === "UPCOMING";
  const isOngoing = tournament.status === "ONGOING";
  const isCompleted = tournament.status === "COMPLETED";

  const [activeTab, setActiveTab] = useState<TabKey>(
    isUpcoming ? "participants" : "results"
  );

  const [playerType, setPlayerType] = useState<"ACADEMY" | "OUTSIDE">("ACADEMY");
  const [studentSearch, setStudentSearch] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [feePaid, setFeePaid] = useState(true);
  const [paymentMode, setPaymentMode] = useState<"UPI" | "CASH">("UPI");

  // Duo team state
  const [teamName, setTeamName] = useState("");
  const [player1Id, setPlayer1Id] = useState("");
  const [player2Id, setPlayer2Id] = useState("");

  // Edit modals
  const [editingTournament, setEditingTournament] = useState(false);
  const [editingParticipant, setEditingParticipant] =
    useState<ParticipantItem | null>(null);
  const [editingTeam, setEditingTeam] = useState<TeamItem | null>(null);
  const [editTeamName, setEditTeamName] = useState("");
  const [editPlayer1Id, setEditPlayer1Id] = useState("");
  const [editPlayer2Id, setEditPlayer2Id] = useState("");

  const [editingMatch, setEditingMatch] = useState<TournamentMatchItem | null>(
    null
  );
  const [editMatchRoundNum, setEditMatchRoundNum] = useState(1);
  const [editMatchRoundName, setEditMatchRoundName] = useState("");
  const [editMatchT1, setEditMatchT1] = useState("");
  const [editMatchT2, setEditMatchT2] = useState("");
  const [editMatchS1, setEditMatchS1] = useState("");
  const [editMatchS2, setEditMatchS2] = useState("");
  const [editMatchWinner, setEditMatchWinner] = useState("AUTO");

  const [editingLog, setEditingLog] =
    useState<TournamentAttendanceLogItem | null>(null);

  // Round match creation state
  const [newRoundNumber, setNewRoundNumber] = useState(1);
  const [newRoundName, setNewRoundName] = useState("Round 1");
  const [matchTeam1Id, setMatchTeam1Id] = useState("");
  const [matchTeam2Id, setMatchTeam2Id] = useState("");

  // Participation pass QR modal
  const [passParticipant, setPassParticipant] =
    useState<ParticipantItem | null>(null);

  // Manual attendance form state
  const [attCodeFilter, setAttCodeFilter] = useState("");
  const [attParticipantId, setAttParticipantId] = useState("");
  const [attStatus, setAttStatus] = useState<
    "PRESENT" | "CHECKED_OUT" | "ABSENT"
  >("PRESENT");
  const [attInfo, setAttInfo] = useState("");

  const [feedback, setFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredStudents = students.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.regNo.toLowerCase().includes(q) ||
      s.fullName.toLowerCase().includes(q)
    );
  });

  function handleSelectAcademyStudent(id: string) {
    setSelectedStudentId(id);
    const found = students.find((s) => s.id === id);
    if (found) {
      setFullName(found.fullName);
      setPhone(found.parentPhone);
    } else {
      setFullName("");
      setPhone("");
    }
  }

  function handleStudentSearchChange(value: string) {
    setStudentSearch(value);
    const q = value.trim().toLowerCase();
    if (!q) return;
    const exact = students.find((s) => s.regNo.toLowerCase() === q);
    if (exact) {
      handleSelectAcademyStudent(exact.id);
      return;
    }
    const matches = students.filter(
      (s) =>
        s.regNo.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q)
    );
    if (matches.length === 1) {
      handleSelectAcademyStudent(matches[0].id);
    }
  }

  function handleRegister(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await registerParticipant(formData);
      setFeedback(res);
      if (res.success) {
        setSelectedStudentId("");
        setStudentSearch("");
        setFullName("");
        setPhone("");
      }
    });
  }

  const assignedIds = new Set<string>();
  for (const t of tournament.teams) {
    assignedIds.add(t.player1Id);
    if (t.player2Id) assignedIds.add(t.player2Id);
  }

  const unassignedPaid = tournament.participants.filter(
    (p) => p.feePaid && !assignedIds.has(p.id)
  );

  function handleCreateTeam(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await createDuoTeam(formData);
      setFeedback(res);
      if (res.success) {
        setTeamName("");
        setPlayer1Id("");
        setPlayer2Id("");
      }
    });
  }

  function openEditTeam(team: TeamItem) {
    setEditingTeam(team);
    setEditTeamName(team.teamName);
    setEditPlayer1Id(team.player1Id);
    setEditPlayer2Id(team.player2Id ?? "");
  }

  function handleUpdateTeam(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateTournamentTeam(formData);
      setFeedback(res);
      if (res.success) {
        setEditingTeam(null);
      }
    });
  }

  function openEditMatch(m: TournamentMatchItem) {
    setEditingMatch(m);
    setEditMatchRoundNum(m.roundNumber);
    setEditMatchRoundName(m.roundName);
    setEditMatchT1(m.team1Id);
    setEditMatchT2(m.team2Id);
    setEditMatchS1(m.team1Score !== null ? String(m.team1Score) : "");
    setEditMatchS2(m.team2Score !== null ? String(m.team2Score) : "");
    setEditMatchWinner(m.winnerTeamId ?? "AUTO");
  }

  function handleUpdateMatch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await updateTournamentMatch(formData);
      setFeedback(res);
      if (res.success) {
        setEditingMatch(null);
      }
    });
  }

  function handleAttendanceCodeFilter(value: string) {
    setAttCodeFilter(value);
    const q = value.trim().toLowerCase();
    if (!q) return;
    const exact = tournament.participants.find(
      (p) => p.participantCode.toLowerCase() === q
    );
    if (exact) {
      setAttParticipantId(exact.id);
      return;
    }
    const matches = tournament.participants.filter(
      (p) =>
        p.participantCode.toLowerCase().includes(q) ||
        p.fullName.toLowerCase().includes(q)
    );
    if (matches.length === 1) {
      setAttParticipantId(matches[0].id);
    }
  }

  function handleLogAttendance(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const res = await recordTournamentAttendance(formData);
      setFeedback(res);
      if (res.success) {
        setAttCodeFilter("");
        setAttParticipantId("");
        setAttInfo("");
      }
    });
  }

  const editableTeamPlayers = editingTeam
    ? tournament.participants.filter(
        (p) =>
          p.id === editingTeam.player1Id ||
          p.id === editingTeam.player2Id ||
          (p.feePaid && !assignedIds.has(p.id))
      )
    : [];

  const winnerTeam = tournament.teams.find(
    (t) => t.id === tournament.winnerTeamId
  );
  const runnerUpTeam = tournament.teams.find(
    (t) => t.id === tournament.runnerUpTeamId
  );

  const tabs: { key: TabKey; label: string; count: number; icon: typeof Users }[] =
    [
      {
        key: "participants",
        label: "Participants",
        count: tournament.participants.length,
        icon: UserPlus,
      },
      {
        key: "pairing",
        label: "Team Pairing",
        count: tournament.teams.length,
        icon: Users,
      },
      {
        key: "attendance",
        label: "Attendance",
        count: tournament.attendanceLogs.length,
        icon: ClipboardCheck,
      },
      {
        key: "results",
        label: "Rounds & Results",
        count: tournament.matches.length,
        icon: Swords,
      },
    ];

  return (
    <div className="space-y-6">
      <div className="no-print">
        <Link
          href="/admin/tournaments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-400 hover:text-orange-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Tournaments
        </Link>

        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-white">
                {tournament.title}
              </h1>
              <span className="rounded-lg bg-zinc-900 px-2.5 py-0.5 text-xs font-bold text-orange-400 ring-1 ring-zinc-700">
                {tournament.format}
              </span>
              {!isCompleted && (
                <button
                  type="button"
                  onClick={() => setEditingTournament(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
                >
                  <Pencil className="h-3 w-3 text-orange-400" />
                  Edit Info
                </button>
              )}
            </div>
            <p className="text-sm text-zinc-400">
              Start: {formatDate(tournament.startDate)} • Entry Fee: ₹
              {tournament.entryFee}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase text-zinc-400">
              Status:
            </span>
            {(["UPCOMING", "ONGOING", "COMPLETED"] as const).map((status) => (
              <button
                key={status}
                type="button"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const res = await updateTournamentStatus(
                      tournament.id,
                      status
                    );
                    setFeedback(res);
                  })
                }
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  tournament.status === status
                    ? "bg-orange-600 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {feedback && (
        <div
          className={`no-print flex items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${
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

      {isCompleted && (
        <div className="no-print rounded-xl border border-slate-300 bg-slate-100 px-4 py-3 text-sm font-medium text-slate-800">
          <strong>Completed (Read-Only View):</strong> All edits are locked.
          Change the tournament status above to{" "}
          <span className="font-semibold">UPCOMING</span> or{" "}
          <span className="font-semibold">ONGOING</span> to make changes.
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="no-print flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "bg-zinc-950 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon
                className={`h-4 w-4 ${
                  active ? "text-orange-400" : "text-slate-400"
                }`}
              />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  active
                    ? "bg-orange-600 text-white"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PARTICIPANTS */}
      {activeTab === "participants" && (
        <div className="no-print space-y-6">
          {isUpcoming ? (
            <form
              onSubmit={handleRegister}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <input type="hidden" name="tournamentId" value={tournament.id} />
              <input type="hidden" name="playerType" value={playerType} />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <UserPlus className="h-4 w-4 text-orange-600" />
                  Register Participant
                </h2>

                <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setPlayerType("ACADEMY");
                      setFullName("");
                      setPhone("");
                    }}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      playerType === "ACADEMY"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500"
                    }`}
                  >
                    Academy Student
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlayerType("OUTSIDE");
                      setSelectedStudentId("");
                      setFullName("");
                      setPhone("");
                    }}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      playerType === "OUTSIDE"
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500"
                    }`}
                  >
                    Outside Player
                  </button>
                </div>
              </div>

              {playerType === "ACADEMY" && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => handleStudentSearchChange(e.target.value)}
                      placeholder="Type Reg No (e.g. BC101) to auto-select..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm focus:border-orange-500 focus:bg-white focus:outline-none"
                    />
                  </div>
                  <select
                    name="studentId"
                    required
                    value={selectedStudentId}
                    onChange={(e) => handleSelectAcademyStudent(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                  >
                    <option value="">-- Select Academy Student --</option>
                    {filteredStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.regNo} — {s.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Player Name
                  </label>
                  <input
                    name="fullName"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Player full name"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Phone (10 Digits)
                  </label>
                  <input
                    name="phone"
                    required
                    pattern="[0-9]{10}"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-3">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    name="feePaid"
                    checked={feePaid}
                    onChange={(e) => setFeePaid(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-orange-600"
                  />
                  Entry Fee Paid (₹{tournament.entryFee})
                </label>

                {feePaid && (
                  <select
                    name="paymentMode"
                    value={paymentMode}
                    onChange={(e) =>
                      setPaymentMode(e.target.value as "UPI" | "CASH")
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    <option value="UPI">UPI</option>
                    <option value="CASH">CASH</option>
                  </select>
                )}
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
              >
                {isPending ? "Registering..." : "Add Participant"}
              </button>
            </form>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800">
              Registration is closed. Participants can only be added or edited
              when status is <strong>UPCOMING</strong>.
            </div>
          )}

          {/* Registered Participants Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">
              Registered Participants ({tournament.participants.length})
            </h2>

            {tournament.participants.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No participants registered yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="pb-2.5 pr-3">Participation ID</th>
                      <th className="pb-2.5 pr-3">Player</th>
                      <th className="pb-2.5 pr-3">Type</th>
                      <th className="pb-2.5 pr-3">Phone</th>
                      <th className="pb-2.5 pr-3">Fee Status</th>
                      <th className="pb-2.5 pr-3">Team Status</th>
                      <th className="pb-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tournament.participants.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-3 font-mono text-xs font-bold text-orange-700">
                          {p.participantCode}
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-slate-900">
                          {p.fullName}
                        </td>
                        <td className="py-2.5 pr-3 text-xs">
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              p.studentId
                                ? "bg-orange-100 text-orange-800"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {p.studentId ? "Academy" : "Outside"}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-600">{p.phone}</td>
                        <td className="py-2.5 pr-3">
                          {p.feePaid ? (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                              Paid ({p.paymentMode || "CASH"})
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                                Unpaid
                              </span>
                              {isUpcoming && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() =>
                                      startTransition(async () => {
                                        const res = await markParticipantPaid(
                                          p.id,
                                          tournament.id,
                                          "UPI"
                                        );
                                        setFeedback(res);
                                      })
                                    }
                                    className="rounded-md border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    UPI
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() =>
                                      startTransition(async () => {
                                        const res = await markParticipantPaid(
                                          p.id,
                                          tournament.id,
                                          "CASH"
                                        );
                                        setFeedback(res);
                                      })
                                    }
                                    className="rounded-md border border-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                                  >
                                    Cash
                                  </button>
                                </>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 text-xs">
                          {assignedIds.has(p.id) ? (
                            <span className="font-semibold text-emerald-700">
                              Assigned
                            </span>
                          ) : (
                            <span className="text-slate-400">Unassigned</span>
                          )}
                        </td>
                        <td className="py-2.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setPassParticipant(p)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <QrCode className="h-3.5 w-3.5 text-orange-600" />
                              Pass
                            </button>
                            {isUpcoming && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setEditingParticipant(p)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-orange-50 hover:text-orange-600"
                                  title="Edit participant"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() =>
                                    startTransition(async () => {
                                      const res = await deleteParticipant(
                                        p.id,
                                        tournament.id
                                      );
                                      setFeedback(res);
                                    })
                                  }
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                  title="Delete participant"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TEAM PAIRING (ONGOING only for edits) */}
      {activeTab === "pairing" && (
        <div className="no-print space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Users className="h-4 w-4 text-orange-600" />
              Team Allocation ({tournament.teams.length})
            </h2>

            {tournament.format === "DUO" && isOngoing && (
              <button
                type="button"
                disabled={isPending || unassignedPaid.length < 2}
                onClick={() =>
                  startTransition(async () => {
                    const res = await randomlyPairRemaining(tournament.id);
                    setFeedback(res);
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
              >
                <Shuffle className="h-3.5 w-3.5 text-orange-400" />
                Randomly Pair ({unassignedPaid.length})
              </button>
            )}
          </div>

          {!isOngoing && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-800">
              Team pairing and editing are only available when status is{" "}
              <strong>ONGOING</strong>.
            </p>
          )}

          {tournament.format === "SOLO" ? (
            <p className="rounded-xl bg-orange-50 p-3 text-xs text-orange-800">
              SOLO format automatically creates a 1-player team when each
              participant is registered.
            </p>
          ) : isOngoing ? (
            <form
              onSubmit={handleCreateTeam}
              className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <input type="hidden" name="tournamentId" value={tournament.id} />
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Team Name
                </label>
                <input
                  name="teamName"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Shuttle Strikers"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  name="player1Id"
                  required
                  value={player1Id}
                  onChange={(e) => setPlayer1Id(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Player 1 (Paid) --</option>
                  {unassignedPaid.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.participantCode} — {p.fullName}
                    </option>
                  ))}
                </select>

                <select
                  name="player2Id"
                  value={player2Id}
                  onChange={(e) => setPlayer2Id(e.target.value)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Player 2 (Optional — Assign Later) --</option>
                  {unassignedPaid
                    .filter((p) => p.id !== player1Id)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.participantCode} — {p.fullName}
                      </option>
                    ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={isPending || unassignedPaid.length < 1}
                className="w-full rounded-xl bg-orange-600 py-2 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
              >
                Create DUO Team
              </button>
            </form>
          ) : null}

          {tournament.teams.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No teams allocated yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {tournament.teams.map((team) => (
                <div
                  key={team.id}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {team.teamName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {team.player1Name}
                      {team.player2Name ? (
                        ` & ${team.player2Name}`
                      ) : tournament.format === "DUO" ? (
                        <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                          Partner TBD (Assign Later)
                        </span>
                      ) : (
                        ""
                      )}
                    </p>
                  </div>
                  {isOngoing && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => openEditTeam(team)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-orange-50 hover:text-orange-600"
                        title="Edit team / assign partner"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await deleteTournamentTeam(
                              team.id,
                              tournament.id
                            );
                            setFeedback(res);
                          })
                        }
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        title="Remove team"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ATTENDANCE (ONGOING only for edits) */}
      {activeTab === "attendance" && (
        <div className="no-print space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-orange-600" />
            <h2 className="text-base font-bold text-slate-900">
              QR Tournament Attendance System ({tournament.attendanceLogs.length})
            </h2>
          </div>

          {!isOngoing ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
              Tournament attendance can only be marked or edited when status is{" "}
              <strong>ONGOING</strong>.
            </p>
          ) : (
            <>
              <TournamentQrScanner tournamentId={tournament.id} />

              <form
                onSubmit={handleLogAttendance}
                className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-5"
              >
                <input
                  type="hidden"
                  name="tournamentId"
                  value={tournament.id}
                />

                <input
                  type="text"
                  name="participantCode"
                  value={attCodeFilter}
                  onChange={(e) => handleAttendanceCodeFilter(e.target.value)}
                  placeholder="ID (e.g. TP101)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm uppercase focus:border-orange-500 focus:outline-none"
                />

                <select
                  name="participantId"
                  value={attParticipantId}
                  onChange={(e) => setAttParticipantId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                >
                  <option value="">-- Select Participant --</option>
                  {tournament.participants.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.participantCode} — {p.fullName}
                    </option>
                  ))}
                </select>

                <select
                  name="status"
                  value={attStatus}
                  onChange={(e) =>
                    setAttStatus(
                      e.target.value as "PRESENT" | "CHECKED_OUT" | "ABSENT"
                    )
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                >
                  <option value="PRESENT">PRESENT</option>
                  <option value="CHECKED_OUT">CHECKED_OUT</option>
                  <option value="ABSENT">ABSENT</option>
                </select>

                <input
                  type="text"
                  name="info"
                  value={attInfo}
                  onChange={(e) => setAttInfo(e.target.value)}
                  placeholder="Info (e.g. Court 2 / Round 1)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />

                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  {isPending ? "Logging..." : "Log Attendance"}
                </button>
              </form>
            </>
          )}

          {tournament.attendanceLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No tournament attendance logs yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="pb-2.5 pr-3">Participation ID</th>
                    <th className="pb-2.5 pr-3">Player</th>
                    <th className="pb-2.5 pr-3">Type</th>
                    <th className="pb-2.5 pr-3">Status</th>
                    <th className="pb-2.5 pr-3">Info / Notes</th>
                    <th className="pb-2.5 pr-3">Logged At</th>
                    <th className="pb-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tournament.attendanceLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-3 font-mono text-xs font-bold text-orange-700">
                        {log.participantCode}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {log.fullName}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-600">
                        {log.isAcademy ? "Academy" : "Outside"}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            log.status === "PRESENT"
                              ? "bg-emerald-100 text-emerald-800"
                              : log.status === "CHECKED_OUT"
                                ? "bg-sky-100 text-sky-800"
                                : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-700">
                        {log.info || "—"}
                      </td>
                      <td className="py-2.5 pr-3 text-xs text-slate-500">
                        {formatDateTime(log.loggedAt)}
                      </td>
                      <td className="py-2.5 text-right">
                        {isOngoing && (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingLog(log)}
                              className="rounded-lg p-1 text-slate-400 hover:bg-orange-50 hover:text-orange-600"
                              title="Edit log"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() =>
                                startTransition(async () => {
                                  const res =
                                    await deleteTournamentAttendanceLog(
                                      log.id,
                                      tournament.id
                                    );
                                  setFeedback(res);
                                })
                              }
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Delete log"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: ROUNDS & RESULTS */}
      {activeTab === "results" && (
        <div className="no-print space-y-6">
          {/* Winner & Runner-Up Standings Card */}
          <div className="rounded-2xl border border-orange-200 bg-gradient-to-r from-zinc-950 via-zinc-900 to-orange-950 p-5 text-white shadow-sm">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <Trophy className="h-7 w-7 text-orange-400" />
                <div>
                  <h2 className="text-base font-bold">
                    Tournament Standings (Winner &amp; Runner-Up)
                  </h2>
                  <p className="text-xs text-zinc-300">
                    Auto-calculate from completed rounds or edit manually below.
                  </p>
                </div>
              </div>

              {!isCompleted && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await calculateTournamentStandings(
                        tournament.id
                      );
                      setFeedback(res);
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  <Calculator className="h-4 w-4" />
                  Calculate Winner &amp; Runner-Up
                </button>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  const res = await updateTournamentStandings(fd);
                  setFeedback(res);
                });
              }}
              className="mt-4 grid gap-3 sm:grid-cols-3"
            >
              <input type="hidden" name="tournamentId" value={tournament.id} />

              <div className="rounded-xl bg-white/10 p-3">
                <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase text-amber-300">
                  <Trophy className="h-3.5 w-3.5" />
                  Winner {winnerTeam ? `(${winnerTeam.teamName})` : ""}
                </label>
                <select
                  name="winnerTeamId"
                  disabled={isCompleted}
                  defaultValue={tournament.winnerTeamId ?? ""}
                  key={`w-${tournament.winnerTeamId ?? "none"}`}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white disabled:opacity-75"
                >
                  <option value="">-- Not Decided --</option>
                  {tournament.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.teamName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl bg-white/10 p-3">
                <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase text-zinc-300">
                  <Award className="h-3.5 w-3.5" />
                  Runner-Up {runnerUpTeam ? `(${runnerUpTeam.teamName})` : ""}
                </label>
                <select
                  name="runnerUpTeamId"
                  disabled={isCompleted}
                  defaultValue={tournament.runnerUpTeamId ?? ""}
                  key={`r-${tournament.runnerUpTeamId ?? "none"}`}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white disabled:opacity-75"
                >
                  <option value="">-- Not Decided --</option>
                  {tournament.teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.teamName}
                    </option>
                  ))}
                </select>
              </div>

              {!isCompleted && (
                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="w-full rounded-xl border border-orange-500/40 bg-white/10 py-2.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-60"
                  >
                    Save Manual Standings
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Round-by-Round Match Pairings & Results */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Swords className="h-5 w-5 text-orange-600" />
                Round Pairings &amp; Match Results ({tournament.matches.length})
              </h2>

              {isOngoing && (
                <button
                  type="button"
                  disabled={isPending || tournament.teams.length < 2}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await autoPairRoundMatches(
                        tournament.id,
                        newRoundNumber,
                        newRoundName
                      );
                      setFeedback(res);
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  <Shuffle className="h-3.5 w-3.5 text-orange-400" />
                  Auto-Pair {newRoundName || `Round ${newRoundNumber}`}
                </button>
              )}
            </div>

            {!isOngoing && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                Round match pairings and results can only be created or edited
                when status is <strong>ONGOING</strong>.
              </p>
            )}

            {isOngoing && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  startTransition(async () => {
                    const res = await createTournamentMatch(fd);
                    setFeedback(res);
                    if (res.success) {
                      setMatchTeam1Id("");
                      setMatchTeam2Id("");
                    }
                  });
                }}
                className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-5"
              >
                <input
                  type="hidden"
                  name="tournamentId"
                  value={tournament.id}
                />

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                    Round #
                  </label>
                  <input
                    name="roundNumber"
                    type="number"
                    min={1}
                    value={newRoundNumber}
                    onChange={(e) => {
                      const n = Math.max(1, Number(e.target.value) || 1);
                      setNewRoundNumber(n);
                      setNewRoundName(`Round ${n}`);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                    Round Name
                  </label>
                  <input
                    name="roundName"
                    value={newRoundName}
                    onChange={(e) => setNewRoundName(e.target.value)}
                    placeholder="Round 1 / Semifinals / Final"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                    Team 1
                  </label>
                  <select
                    name="team1Id"
                    required
                    value={matchTeam1Id}
                    onChange={(e) => setMatchTeam1Id(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">-- Select Team 1 --</option>
                    {tournament.teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                    Team 2
                  </label>
                  <select
                    name="team2Id"
                    required
                    value={matchTeam2Id}
                    onChange={(e) => setMatchTeam2Id(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">-- Select Team 2 --</option>
                    {tournament.teams
                      .filter((t) => t.id !== matchTeam1Id)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.teamName}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isPending || tournament.teams.length < 2}
                    className="w-full rounded-xl bg-orange-600 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-50"
                  >
                    Add Match
                  </button>
                </div>
              </form>
            )}

            {tournament.matches.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No round matches scheduled yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {tournament.matches.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="rounded-lg bg-zinc-900 px-2.5 py-0.5 text-xs font-bold text-orange-400">
                        R{m.roundNumber} • {m.roundName}
                      </span>
                      <span
                        className={`font-semibold ${
                          m.winnerTeamId === m.team1Id
                            ? "text-emerald-700"
                            : "text-slate-900"
                        }`}
                      >
                        {m.team1Name}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-800">
                        {m.team1Score !== null && m.team2Score !== null
                          ? `${m.team1Score} - ${m.team2Score}`
                          : "vs"}
                      </span>
                      <span
                        className={`font-semibold ${
                          m.winnerTeamId === m.team2Id
                            ? "text-emerald-700"
                            : "text-slate-900"
                        }`}
                      >
                        {m.team2Name}
                      </span>
                      {m.winnerTeamName && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                          Winner: {m.winnerTeamName}
                        </span>
                      )}
                    </div>

                    {isOngoing && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditMatch(m)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Pencil className="h-3 w-3 text-orange-600" />
                          Score / Edit
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await deleteTournamentMatch(
                                m.id,
                                tournament.id
                              );
                              setFeedback(res);
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete match"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Tournament Details Modal */}
      {editingTournament && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Edit Tournament Info
              </h3>
              <button
                type="button"
                onClick={() => setEditingTournament(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  const res = await updateTournamentDetails(fd);
                  setFeedback(res);
                  if (res.success) setEditingTournament(false);
                });
              }}
              className="space-y-4"
            >
              <input type="hidden" name="tournamentId" value={tournament.id} />
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Title
                </label>
                <input
                  name="title"
                  required
                  defaultValue={tournament.title}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Format
                  </label>
                  <select
                    name="format"
                    defaultValue={tournament.format}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="SOLO">SOLO</option>
                    <option value="DUO">DUO</option>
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
                    defaultValue={tournament.entryFee}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Start Date
                  </label>
                  <input
                    name="startDate"
                    type="date"
                    required
                    defaultValue={formatDateInputValue(tournament.startDate)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Status
                  </label>
                  <select
                    name="status"
                    defaultValue={tournament.status}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="UPCOMING">UPCOMING</option>
                    <option value="ONGOING">ONGOING</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTournament(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
                >
                  Save Info
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Participant Modal */}
      {editingParticipant && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Edit Participant ({editingParticipant.participantCode})
              </h3>
              <button
                type="button"
                onClick={() => setEditingParticipant(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  const res = await updateParticipant(fd);
                  setFeedback(res);
                  if (res.success) setEditingParticipant(null);
                });
              }}
              className="space-y-4"
            >
              <input
                type="hidden"
                name="participantId"
                value={editingParticipant.id}
              />
              <input type="hidden" name="tournamentId" value={tournament.id} />
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Full Name
                </label>
                <input
                  name="fullName"
                  required
                  defaultValue={editingParticipant.fullName}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Phone (10 Digits)
                </label>
                <input
                  name="phone"
                  required
                  pattern="[0-9]{10}"
                  maxLength={10}
                  defaultValue={editingParticipant.phone}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    name="feePaid"
                    defaultChecked={editingParticipant.feePaid}
                    className="h-4 w-4 rounded border-slate-300 text-orange-600"
                  />
                  Fee Paid
                </label>
                <select
                  name="paymentMode"
                  defaultValue={editingParticipant.paymentMode ?? "UPI"}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="UPI">UPI</option>
                  <option value="CASH">CASH</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingParticipant(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Team Modal */}
      {editingTeam && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Edit Team</h3>
              <button
                type="button"
                onClick={() => setEditingTeam(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateTeam} className="space-y-4">
              <input type="hidden" name="teamId" value={editingTeam.id} />
              <input type="hidden" name="tournamentId" value={tournament.id} />

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Team Name
                </label>
                <input
                  name="teamName"
                  required
                  value={editTeamName}
                  onChange={(e) => setEditTeamName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Player 1
                </label>
                <select
                  name="player1Id"
                  required
                  value={editPlayer1Id}
                  onChange={(e) => setEditPlayer1Id(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {editableTeamPlayers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.participantCode} — {p.fullName}
                    </option>
                  ))}
                </select>
              </div>

              {tournament.format === "DUO" && (
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Player 2 (Optional)
                  </label>
                  <select
                    name="player2Id"
                    value={editPlayer2Id}
                    onChange={(e) => setEditPlayer2Id(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="">-- Unassigned (Assign Later) --</option>
                    {editableTeamPlayers
                      .filter((p) => p.id !== editPlayer1Id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.participantCode} — {p.fullName}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingTeam(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                >
                  {isPending ? "Saving..." : "Save Team"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Match & Score Modal */}
      {editingMatch && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Edit Match &amp; Score
              </h3>
              <button
                type="button"
                onClick={() => setEditingMatch(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUpdateMatch} className="space-y-4">
              <input type="hidden" name="matchId" value={editingMatch.id} />
              <input type="hidden" name="tournamentId" value={tournament.id} />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Round #
                  </label>
                  <input
                    name="roundNumber"
                    type="number"
                    min={1}
                    value={editMatchRoundNum}
                    onChange={(e) =>
                      setEditMatchRoundNum(Number(e.target.value) || 1)
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Round Name
                  </label>
                  <input
                    name="roundName"
                    value={editMatchRoundName}
                    onChange={(e) => setEditMatchRoundName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Team 1
                  </label>
                  <select
                    name="team1Id"
                    value={editMatchT1}
                    onChange={(e) => setEditMatchT1(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {tournament.teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Team 1 Score
                  </label>
                  <input
                    name="team1Score"
                    type="number"
                    min={0}
                    value={editMatchS1}
                    onChange={(e) => setEditMatchS1(e.target.value)}
                    placeholder="21"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Team 2
                  </label>
                  <select
                    name="team2Id"
                    value={editMatchT2}
                    onChange={(e) => setEditMatchT2(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {tournament.teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                    Team 2 Score
                  </label>
                  <input
                    name="team2Score"
                    type="number"
                    min={0}
                    value={editMatchS2}
                    onChange={(e) => setEditMatchS2(e.target.value)}
                    placeholder="18"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Winner (Auto from Score or Manual)
                </label>
                <select
                  name="winnerTeamId"
                  value={editMatchWinner}
                  onChange={(e) => setEditMatchWinner(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="AUTO">Auto-determine from score</option>
                  {tournament.teams
                    .filter((t) => t.id === editMatchT1 || t.id === editMatchT2)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.teamName}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMatch(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
                >
                  Save Match
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Attendance Log Modal */}
      {editingLog && (
        <div className="no-print fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Edit Attendance Log ({editingLog.participantCode})
              </h3>
              <button
                type="button"
                onClick={() => setEditingLog(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                startTransition(async () => {
                  const res = await updateTournamentAttendanceLog(fd);
                  setFeedback(res);
                  if (res.success) setEditingLog(null);
                });
              }}
              className="space-y-4"
            >
              <input type="hidden" name="logId" value={editingLog.id} />
              <input type="hidden" name="tournamentId" value={tournament.id} />
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Status
                </label>
                <select
                  name="status"
                  defaultValue={editingLog.status}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="PRESENT">PRESENT</option>
                  <option value="CHECKED_OUT">CHECKED_OUT</option>
                  <option value="ABSENT">ABSENT</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">
                  Info / Notes
                </label>
                <input
                  name="info"
                  defaultValue={editingLog.info ?? ""}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingLog(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-700"
                >
                  Save Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Tournament Participation Pass Modal */}
      {passParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="no-print mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Tournament Participation Pass
              </h3>
              <button
                type="button"
                onClick={() => setPassParticipant(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border-2 border-orange-600 bg-white text-center">
              <div className="flex items-center justify-center gap-2 bg-[#12306b] px-4 py-3">
                <img
                  src="/logo.jpeg"
                  alt="Mount Carmel Badminton"
                  className="h-7 w-11 rounded-md object-cover"
                />
                <span className="text-xs font-bold uppercase tracking-wider text-orange-400">
                  {tournament.title}
                </span>
              </div>

              <div className="flex flex-col items-center p-5">
                <h4 className="text-lg font-bold text-slate-900">
                  {passParticipant.fullName}
                </h4>
                <span className="mt-1 rounded-full bg-orange-600 px-3 py-0.5 font-mono text-xs font-bold text-white">
                  {passParticipant.participantCode}
                </span>

                <div className="my-4 rounded-xl border border-slate-100 bg-white p-3 shadow-sm">
                  <QRCode value={passParticipant.participantCode} size={150} />
                </div>

                <p className="text-xs text-slate-500">
                  {passParticipant.studentId
                    ? "Academy Player"
                    : "Outside Player"}{" "}
                  • {passParticipant.feePaid ? "Fee Paid" : "Fee Unpaid"}
                </p>
              </div>
            </div>

            <div className="no-print mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
              >
                <Printer className="h-4 w-4" />
                Print Pass
              </button>
              <button
                type="button"
                onClick={() => setPassParticipant(null)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
