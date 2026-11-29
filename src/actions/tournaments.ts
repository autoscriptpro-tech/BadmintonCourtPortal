"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export interface TournamentActionResult {
  success: boolean;
  message: string;
}

export interface TournamentScanResult {
  status: "SUCCESS" | "NOT_FOUND";
  direction?: "IN" | "OUT";
  participantCode: string;
  playerName?: string;
  feePaid?: boolean;
  message: string;
  loggedAt: string;
}

async function getTournamentStatus(tournamentId: string): Promise<string | null> {
  const t = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: { status: true },
  });
  return t?.status ?? null;
}

async function generateNextParticipantCode(): Promise<string> {
  const existing = await prisma.tournamentParticipant.findMany({
    select: { participantCode: true },
  });
  let maxNum = 100;
  for (const p of existing) {
    const match = /^TP(\d+)$/i.exec(p.participantCode.trim());
    if (match) {
      const num = Number.parseInt(match[1], 10);
      if (num > maxNum) maxNum = num;
    }
  }
  return `TP${maxNum + 1}`;
}

export async function createTournament(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const title = String(formData.get("title") ?? "").trim();
  const format = String(formData.get("format") ?? "SOLO");
  const entryFee = Number(formData.get("entryFee") ?? 0);
  const startDateStr = String(formData.get("startDate") ?? "");

  if (!title || !startDateStr || !Number.isFinite(entryFee) || entryFee < 0) {
    return {
      success: false,
      message: "Title, valid entry fee, and start date are required.",
    };
  }

  if (format !== "SOLO" && format !== "DUO") {
    return { success: false, message: "Format must be SOLO or DUO." };
  }

  await prisma.tournament.create({
    data: {
      title,
      format,
      entryFee: Math.round(entryFee),
      startDate: new Date(`${startDateStr}T09:00:00`),
      status: "UPCOMING",
    },
  });

  revalidatePath("/admin/tournaments");
  revalidatePath("/admin");
  revalidatePath("/");
  return { success: true, message: `Created tournament "${title}".` };
}

export async function updateTournamentDetails(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const format = String(formData.get("format") ?? "SOLO");
  const entryFee = Number(formData.get("entryFee") ?? 0);
  const startDateStr = String(formData.get("startDate") ?? "");
  const status = String(formData.get("status") ?? "UPCOMING");

  if (!tournamentId || !title || !startDateStr || !Number.isFinite(entryFee) || entryFee < 0) {
    return { success: false, message: "All tournament fields are required." };
  }

  const currentStatus = await getTournamentStatus(tournamentId);
  if (!currentStatus) {
    return { success: false, message: "Tournament not found." };
  }
  if (currentStatus === "COMPLETED") {
    return {
      success: false,
      message: "Tournament is COMPLETED. Change status before editing.",
    };
  }

  await prisma.tournament.update({
    where: { id: tournamentId },
    data: {
      title,
      format: format === "DUO" ? "DUO" : "SOLO",
      entryFee: Math.round(entryFee),
      startDate: new Date(`${startDateStr}T09:00:00`),
      status:
        status === "ONGOING" || status === "COMPLETED" ? status : "UPCOMING",
    },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/admin/tournaments");
  revalidatePath("/admin");
  revalidatePath("/");
  return { success: true, message: `Updated tournament "${title}".` };
}

export async function updateTournamentStatus(
  tournamentId: string,
  status: "UPCOMING" | "ONGOING" | "COMPLETED"
): Promise<TournamentActionResult> {
  await requireAdmin();

  await prisma.tournament.update({
    where: { id: tournamentId },
    data: { status },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/admin/tournaments");
  revalidatePath("/admin");
  revalidatePath("/");
  return { success: true, message: `Tournament status updated to ${status}.` };
}

export async function registerParticipant(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const playerType = String(formData.get("playerType") ?? "ACADEMY");
  const studentId = String(formData.get("studentId") ?? "") || null;
  const fullNameInput = String(formData.get("fullName") ?? "").trim();
  const phoneInput = String(formData.get("phone") ?? "")
    .replace(/\D/g, "")
    .slice(-10);
  const feePaid =
    formData.get("feePaid") === "true" || formData.get("feePaid") === "on";
  const paymentModeRaw = String(formData.get("paymentMode") ?? "");
  const paymentMode =
    feePaid && (paymentModeRaw === "CASH" || paymentModeRaw === "UPI")
      ? paymentModeRaw
      : null;

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
  });
  if (!tournament) {
    return { success: false, message: "Tournament not found." };
  }
  if (tournament.status !== "UPCOMING") {
    return {
      success: false,
      message: "Registration is only open when tournament status is UPCOMING.",
    };
  }

  let resolvedName = fullNameInput;
  let resolvedPhone = phoneInput;
  let resolvedStudentId: string | null = null;

  if (playerType === "ACADEMY") {
    if (!studentId) {
      return { success: false, message: "Please select an academy student." };
    }
    const student = await prisma.student.findUnique({
      where: { id: studentId },
    });
    if (!student) {
      return { success: false, message: "Selected student not found." };
    }
    resolvedStudentId = student.id;
    resolvedName = resolvedName || student.fullName;
    resolvedPhone = resolvedPhone || student.parentPhone;
  }

  if (!resolvedName || resolvedPhone.length !== 10) {
    return {
      success: false,
      message:
        "Player full name and a valid 10-digit phone number are required.",
    };
  }

  const participantCode = await generateNextParticipantCode();

  await prisma.$transaction(async (tx) => {
    const participant = await tx.tournamentParticipant.create({
      data: {
        participantCode,
        tournamentId,
        studentId: resolvedStudentId,
        fullName: resolvedName,
        phone: resolvedPhone,
        feePaid,
        paymentMode,
      },
    });

    if (tournament.format === "SOLO") {
      await tx.tournamentTeam.create({
        data: {
          tournamentId,
          teamName: resolvedName,
          player1Id: participant.id,
          player2Id: null,
        },
      });
    }
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return {
    success: true,
    message: `Registered ${resolvedName} (Participation ID: ${participantCode}).`,
  };
}

export async function updateParticipant(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const participantId = String(formData.get("participantId") ?? "");
  const tournamentId = String(formData.get("tournamentId") ?? "");
  const fullName = String(formData.get("fullName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "")
    .replace(/\D/g, "")
    .slice(-10);
  const feePaid =
    formData.get("feePaid") === "true" || formData.get("feePaid") === "on";
  const paymentModeRaw = String(formData.get("paymentMode") ?? "");
  const paymentMode =
    feePaid && (paymentModeRaw === "CASH" || paymentModeRaw === "UPI")
      ? paymentModeRaw
      : null;

  if (!participantId || !tournamentId || !fullName || phone.length !== 10) {
    return {
      success: false,
      message: "Name and 10-digit phone number are required.",
    };
  }

  if ((await getTournamentStatus(tournamentId)) !== "UPCOMING") {
    return {
      success: false,
      message: "Participant edits are only allowed when status is UPCOMING.",
    };
  }

  await prisma.tournamentParticipant.update({
    where: { id: participantId },
    data: { fullName, phone, feePaid, paymentMode },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return { success: true, message: `Updated participant ${fullName}.` };
}

export async function deleteParticipant(
  participantId: string,
  tournamentId: string
): Promise<TournamentActionResult> {
  await requireAdmin();

  if ((await getTournamentStatus(tournamentId)) !== "UPCOMING") {
    return {
      success: false,
      message: "Participants can only be removed when status is UPCOMING.",
    };
  }

  await prisma.tournamentParticipant.delete({
    where: { id: participantId },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return { success: true, message: "Participant removed." };
}

export async function markParticipantPaid(
  participantId: string,
  tournamentId: string,
  paymentMode: "CASH" | "UPI"
): Promise<TournamentActionResult> {
  await requireAdmin();

  if ((await getTournamentStatus(tournamentId)) === "COMPLETED") {
    return {
      success: false,
      message: "Fee status cannot be changed after tournament is COMPLETED.",
    };
  }

  await prisma.tournamentParticipant.update({
    where: { id: participantId },
    data: {
      feePaid: true,
      paymentMode,
    },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/admin/fees");
  revalidatePath("/admin");
  return {
    success: true,
    message: `Marked participant fee paid (${paymentMode}).`,
  };
}

export async function createDuoTeam(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const teamName = String(formData.get("teamName") ?? "").trim();
  const player1Id = String(formData.get("player1Id") ?? "");
  const player2IdRaw = String(formData.get("player2Id") ?? "");
  const player2Id = player2IdRaw || null;

  if (!tournamentId || !teamName || !player1Id) {
    return {
      success: false,
      message: "Team name and at least Player 1 are required.",
    };
  }

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Team pairing is only allowed when status is ONGOING.",
    };
  }

  if (player2Id && player1Id === player2Id) {
    return { success: false, message: "Please select two different players." };
  }

  await prisma.tournamentTeam.create({
    data: {
      tournamentId,
      teamName,
      player1Id,
      player2Id,
    },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return {
    success: true,
    message: player2Id
      ? `Team "${teamName}" created.`
      : `Team "${teamName}" created (Player 2 can be assigned later).`,
  };
}

export async function updateTournamentTeam(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const teamId = String(formData.get("teamId") ?? "");
  const tournamentId = String(formData.get("tournamentId") ?? "");
  const teamName = String(formData.get("teamName") ?? "").trim();
  const player1Id = String(formData.get("player1Id") ?? "");
  const player2IdRaw = String(formData.get("player2Id") ?? "");
  const player2Id = player2IdRaw || null;

  if (!teamId || !tournamentId || !teamName || !player1Id) {
    return {
      success: false,
      message: "Team name and Player 1 are required.",
    };
  }

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Team editing is only allowed when status is ONGOING.",
    };
  }

  if (player2Id && player1Id === player2Id) {
    return {
      success: false,
      message: "Player 1 and Player 2 must be different.",
    };
  }

  await prisma.tournamentTeam.update({
    where: { id: teamId },
    data: {
      teamName,
      player1Id,
      player2Id,
    },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return { success: true, message: `Updated team "${teamName}".` };
}

export async function randomlyPairRemaining(
  tournamentId: string
): Promise<TournamentActionResult> {
  await requireAdmin();

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    include: {
      participants: true,
      teams: true,
    },
  });

  if (!tournament || tournament.format !== "DUO") {
    return {
      success: false,
      message: "Random pairing is only available for DUO tournaments.",
    };
  }

  if (tournament.status !== "ONGOING") {
    return {
      success: false,
      message: "Team pairing is only allowed when status is ONGOING.",
    };
  }

  const assignedIds = new Set<string>();
  for (const t of tournament.teams) {
    assignedIds.add(t.player1Id);
    if (t.player2Id) assignedIds.add(t.player2Id);
  }

  const unassignedPaid = tournament.participants.filter(
    (p) => p.feePaid && !assignedIds.has(p.id)
  );

  if (unassignedPaid.length < 2) {
    return {
      success: false,
      message:
        "Need at least 2 unassigned paid participants to form a random pair.",
    };
  }

  const shuffled = [...unassignedPaid];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const pairsCount = Math.floor(shuffled.length / 2);
  const baseIndex = tournament.teams.length;

  await prisma.$transaction(
    Array.from({ length: pairsCount }, (_, idx) => {
      const p1 = shuffled[idx * 2];
      const p2 = shuffled[idx * 2 + 1];
      return prisma.tournamentTeam.create({
        data: {
          tournamentId,
          teamName: `Team ${baseIndex + idx + 1}`,
          player1Id: p1.id,
          player2Id: p2.id,
        },
      });
    })
  );

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return {
    success: true,
    message: `Randomly paired ${pairsCount} team${pairsCount > 1 ? "s" : ""}.`,
  };
}

export async function deleteTournamentTeam(
  teamId: string,
  tournamentId: string
): Promise<TournamentActionResult> {
  await requireAdmin();

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Teams can only be modified when status is ONGOING.",
    };
  }

  await prisma.tournamentTeam.delete({ where: { id: teamId } });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return { success: true, message: "Team removed." };
}

export async function scanTournamentAttendance(
  tournamentId: string,
  rawCode: string,
  mode: "AUTO" | "PRESENT" | "CHECKED_OUT" = "AUTO",
  info?: string
): Promise<TournamentScanResult> {
  await requireAdmin();

  const participantCode = rawCode.trim().toUpperCase();
  const now = new Date();

  if (!participantCode) {
    return {
      status: "NOT_FOUND",
      participantCode: "",
      message: "Empty QR code or Participation ID.",
      loggedAt: now.toISOString(),
    };
  }

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      status: "NOT_FOUND",
      participantCode,
      message: "Attendance can only be marked when tournament status is ONGOING.",
      loggedAt: now.toISOString(),
    };
  }

  const participant = await prisma.tournamentParticipant.findFirst({
    where: { tournamentId, participantCode },
  });

  if (!participant) {
    return {
      status: "NOT_FOUND",
      participantCode,
      message: `Participant "${participantCode}" not found in this tournament.`,
      loggedAt: now.toISOString(),
    };
  }

  let nextStatus: "PRESENT" | "CHECKED_OUT" = "PRESENT";
  let direction: "IN" | "OUT" = "IN";

  if (mode === "CHECKED_OUT") {
    nextStatus = "CHECKED_OUT";
    direction = "OUT";
  } else if (mode === "AUTO") {
    const latest = await prisma.tournamentAttendanceLog.findFirst({
      where: { tournamentId, participantId: participant.id },
      orderBy: { loggedAt: "desc" },
    });
    if (latest && latest.status === "PRESENT") {
      nextStatus = "CHECKED_OUT";
      direction = "OUT";
    }
  }

  await prisma.tournamentAttendanceLog.create({
    data: {
      tournamentId,
      participantId: participant.id,
      status: nextStatus,
      info: info?.trim() || (direction === "IN" ? "QR Check-In" : "QR Check-Out"),
      loggedAt: now,
    },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);

  return {
    status: "SUCCESS",
    direction,
    participantCode: participant.participantCode,
    playerName: participant.fullName,
    feePaid: participant.feePaid,
    message:
      direction === "IN"
        ? `Checked IN: ${participant.fullName} (${participant.participantCode})`
        : `Checked OUT: ${participant.fullName} (${participant.participantCode})`,
    loggedAt: now.toISOString(),
  };
}

export async function recordTournamentAttendance(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const participantId = String(formData.get("participantId") ?? "");
  const participantCode = String(formData.get("participantCode") ?? "")
    .trim()
    .toUpperCase();
  const status = String(formData.get("status") ?? "PRESENT");
  const info = String(formData.get("info") ?? "").trim() || null;

  if (!tournamentId) {
    return { success: false, message: "Tournament ID is required." };
  }

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Attendance can only be marked when tournament status is ONGOING.",
    };
  }

  if (
    status !== "PRESENT" &&
    status !== "CHECKED_OUT" &&
    status !== "ABSENT"
  ) {
    return { success: false, message: "Invalid attendance status." };
  }

  const participant = participantId
    ? await prisma.tournamentParticipant.findFirst({
        where: { id: participantId, tournamentId },
      })
    : await prisma.tournamentParticipant.findFirst({
        where: { participantCode, tournamentId },
      });

  if (!participant) {
    return {
      success: false,
      message: participantCode
        ? `No participant with ID "${participantCode}" in this tournament.`
        : "Please select a participant or enter a valid Participation ID.",
    };
  }

  await prisma.tournamentAttendanceLog.create({
    data: {
      tournamentId,
      participantId: participant.id,
      status,
      info,
    },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  return {
    success: true,
    message: `Logged ${status} for ${participant.fullName} (${participant.participantCode}).`,
  };
}

export async function updateTournamentAttendanceLog(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const logId = String(formData.get("logId") ?? "");
  const tournamentId = String(formData.get("tournamentId") ?? "");
  const status = String(formData.get("status") ?? "PRESENT");
  const info = String(formData.get("info") ?? "").trim() || null;

  if (!logId || !tournamentId) {
    return { success: false, message: "Log ID is required." };
  }

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Attendance logs can only be edited when status is ONGOING.",
    };
  }

  await prisma.tournamentAttendanceLog.update({
    where: { id: logId },
    data: { status, info },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  return { success: true, message: "Attendance log updated." };
}

export async function deleteTournamentAttendanceLog(
  logId: string,
  tournamentId: string
): Promise<TournamentActionResult> {
  await requireAdmin();

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Attendance logs can only be deleted when status is ONGOING.",
    };
  }

  await prisma.tournamentAttendanceLog.delete({ where: { id: logId } });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  return { success: true, message: "Attendance log deleted." };
}

export async function createTournamentMatch(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const roundNumber = Math.max(1, Number(formData.get("roundNumber") ?? 1));
  const roundName =
    String(formData.get("roundName") ?? "").trim() || `Round ${roundNumber}`;
  const team1Id = String(formData.get("team1Id") ?? "");
  const team2Id = String(formData.get("team2Id") ?? "");

  if (!tournamentId || !team1Id || !team2Id) {
    return { success: false, message: "Both teams are required." };
  }
  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Round pairings can only be created when status is ONGOING.",
    };
  }
  if (team1Id === team2Id) {
    return { success: false, message: "Please select two different teams." };
  }

  await prisma.tournamentMatch.create({
    data: {
      tournamentId,
      roundNumber,
      roundName,
      team1Id,
      team2Id,
      status: "SCHEDULED",
    },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return { success: true, message: `Added match in ${roundName}.` };
}

export async function autoPairRoundMatches(
  tournamentId: string,
  roundNumber: number,
  roundName: string
): Promise<TournamentActionResult> {
  await requireAdmin();

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Round pairings can only be created when status is ONGOING.",
    };
  }

  const [teams, existingMatches] = await Promise.all([
    prisma.tournamentTeam.findMany({
      where: { tournamentId },
      orderBy: { teamName: "asc" },
    }),
    prisma.tournamentMatch.findMany({
      where: { tournamentId },
      orderBy: { roundNumber: "asc" },
    }),
  ]);

  let candidateTeamIds: string[] = [];

  if (roundNumber > 1) {
    const prevRoundWinners = existingMatches
      .filter((m) => m.roundNumber === roundNumber - 1 && m.winnerTeamId)
      .map((m) => m.winnerTeamId as string);
    if (prevRoundWinners.length >= 2) {
      candidateTeamIds = prevRoundWinners;
    }
  }

  if (candidateTeamIds.length < 2) {
    candidateTeamIds = teams.map((t) => t.id);
  }

  // Exclude teams already scheduled in this round
  const alreadyInRound = new Set<string>();
  for (const m of existingMatches.filter((m) => m.roundNumber === roundNumber)) {
    alreadyInRound.add(m.team1Id);
    alreadyInRound.add(m.team2Id);
  }
  const available = candidateTeamIds.filter((id) => !alreadyInRound.has(id));

  if (available.length < 2) {
    return {
      success: false,
      message: "Need at least 2 available teams to pair for this round.",
    };
  }

  const pairsCount = Math.floor(available.length / 2);
  const resolvedRoundName = roundName.trim() || `Round ${roundNumber}`;

  await prisma.$transaction(
    Array.from({ length: pairsCount }, (_, i) =>
      prisma.tournamentMatch.create({
        data: {
          tournamentId,
          roundNumber,
          roundName: resolvedRoundName,
          team1Id: available[i * 2],
          team2Id: available[i * 2 + 1],
          status: "SCHEDULED",
        },
      })
    )
  );

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return {
    success: true,
    message: `Auto-paired ${pairsCount} match${pairsCount > 1 ? "es" : ""} for ${resolvedRoundName}.`,
  };
}

export async function updateTournamentMatch(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const matchId = String(formData.get("matchId") ?? "");
  const tournamentId = String(formData.get("tournamentId") ?? "");
  const roundNumber = Math.max(1, Number(formData.get("roundNumber") ?? 1));
  const roundName =
    String(formData.get("roundName") ?? "").trim() || `Round ${roundNumber}`;
  const team1Id = String(formData.get("team1Id") ?? "");
  const team2Id = String(formData.get("team2Id") ?? "");
  const t1ScoreRaw = String(formData.get("team1Score") ?? "").trim();
  const t2ScoreRaw = String(formData.get("team2Score") ?? "").trim();
  const team1Score = t1ScoreRaw === "" ? null : Number(t1ScoreRaw);
  const team2Score = t2ScoreRaw === "" ? null : Number(t2ScoreRaw);
  const winnerInput = String(formData.get("winnerTeamId") ?? "AUTO");

  if (!matchId || !tournamentId || !team1Id || !team2Id || team1Id === team2Id) {
    return { success: false, message: "Valid teams and match ID are required." };
  }

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Match scores and pairings can only be edited when status is ONGOING.",
    };
  }

  let winnerTeamId: string | null = null;
  if (winnerInput === "AUTO") {
    if (team1Score !== null && team2Score !== null) {
      if (team1Score > team2Score) winnerTeamId = team1Id;
      else if (team2Score > team1Score) winnerTeamId = team2Id;
    }
  } else if (winnerInput === team1Id || winnerInput === team2Id) {
    winnerTeamId = winnerInput;
  }

  const status = winnerTeamId ? "COMPLETED" : "SCHEDULED";

  await prisma.tournamentMatch.update({
    where: { id: matchId },
    data: {
      roundNumber,
      roundName,
      team1Id,
      team2Id,
      team1Score,
      team2Score,
      winnerTeamId,
      status,
    },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return { success: true, message: "Match updated." };
}

export async function deleteTournamentMatch(
  matchId: string,
  tournamentId: string
): Promise<TournamentActionResult> {
  await requireAdmin();

  if ((await getTournamentStatus(tournamentId)) !== "ONGOING") {
    return {
      success: false,
      message: "Matches can only be deleted when status is ONGOING.",
    };
  }

  await prisma.tournamentMatch.delete({ where: { id: matchId } });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return { success: true, message: "Match removed." };
}

export async function calculateTournamentStandings(
  tournamentId: string
): Promise<TournamentActionResult> {
  await requireAdmin();

  const matches = await prisma.tournamentMatch.findMany({
    where: { tournamentId, status: "COMPLETED", winnerTeamId: { not: null } },
    orderBy: [{ roundNumber: "desc" }, { createdAt: "desc" }],
  });

  if (matches.length === 0) {
    return {
      success: false,
      message: "Complete at least one match to calculate Winner & Runner-Up.",
    };
  }

  const maxRound = matches[0].roundNumber;
  const topRoundMatches = matches.filter((m) => m.roundNumber === maxRound);

  let winnerTeamId: string | null = null;
  let runnerUpTeamId: string | null = null;

  if (topRoundMatches.length === 1) {
    // Final match found!
    const finalMatch = topRoundMatches[0];
    winnerTeamId = finalMatch.winnerTeamId;
    runnerUpTeamId =
      finalMatch.winnerTeamId === finalMatch.team1Id
        ? finalMatch.team2Id
        : finalMatch.team1Id;
  } else {
    // Rank teams by wins then point differential
    const stats = new Map<string, { wins: number; diff: number }>();
    const ensure = (id: string) => {
      if (!stats.has(id)) stats.set(id, { wins: 0, diff: 0 });
      return stats.get(id)!;
    };
    for (const m of matches) {
      const s1 = ensure(m.team1Id);
      const s2 = ensure(m.team2Id);
      if (m.winnerTeamId === m.team1Id) s1.wins += 1;
      if (m.winnerTeamId === m.team2Id) s2.wins += 1;
      if (m.team1Score !== null && m.team2Score !== null) {
        s1.diff += m.team1Score - m.team2Score;
        s2.diff += m.team2Score - m.team1Score;
      }
    }
    const ranked = Array.from(stats.entries()).sort(
      (a, b) => b[1].wins - a[1].wins || b[1].diff - a[1].diff
    );
    winnerTeamId = ranked[0]?.[0] ?? null;
    runnerUpTeamId = ranked[1]?.[0] ?? null;
  }

  const currentStatus = await getTournamentStatus(tournamentId);
  if (!currentStatus) {
    return { success: false, message: "Tournament not found." };
  }
  if (currentStatus === "COMPLETED") {
    return {
      success: false,
      message: "Tournament is COMPLETED. Change status before editing.",
    };
  }

  await prisma.tournament.update({
    where: { id: tournamentId },
    data: { winnerTeamId, runnerUpTeamId },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return {
    success: true,
    message: "Calculated Winner and Runner-Up from match results.",
  };
}

export async function updateTournamentStandings(
  formData: FormData
): Promise<TournamentActionResult> {
  await requireAdmin();

  const tournamentId = String(formData.get("tournamentId") ?? "");
  const winnerTeamId = String(formData.get("winnerTeamId") ?? "") || null;
  const runnerUpTeamId = String(formData.get("runnerUpTeamId") ?? "") || null;

  if (!tournamentId) {
    return { success: false, message: "Tournament ID is required." };
  }
  if (winnerTeamId && runnerUpTeamId && winnerTeamId === runnerUpTeamId) {
    return {
      success: false,
      message: "Winner and Runner-Up must be different teams.",
    };
  }

  const currentStatus = await getTournamentStatus(tournamentId);
  if (!currentStatus) {
    return { success: false, message: "Tournament not found." };
  }
  if (currentStatus === "COMPLETED") {
    return {
      success: false,
      message: "Tournament is COMPLETED. Change status before editing.",
    };
  }

  await prisma.tournament.update({
    where: { id: tournamentId },
    data: { winnerTeamId, runnerUpTeamId },
  });

  revalidatePath(`/admin/tournaments/${tournamentId}`);
  revalidatePath("/");
  return { success: true, message: "Updated Winner & Runner-Up." };
}
