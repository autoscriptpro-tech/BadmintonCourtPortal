"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  Keyboard,
  LogOut,
  LogIn,
} from "lucide-react";
import {
  scanTournamentAttendance,
  type TournamentScanResult,
} from "@/actions/tournaments";

export function TournamentQrScanner({
  tournamentId,
}: {
  tournamentId: string;
}) {
  const [scanMode, setScanMode] = useState<"AUTO" | "PRESENT" | "CHECKED_OUT">(
    "AUTO"
  );
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const [scanInfo, setScanInfo] = useState("");
  const [lastResult, setLastResult] = useState<TournamentScanResult | null>(
    null
  );
  const [isPending, startTransition] = useTransition();

  const scanModeRef = useRef(scanMode);
  scanModeRef.current = scanMode;
  const scanInfoRef = useRef(scanInfo);
  scanInfoRef.current = scanInfo;

  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(
    null
  );
  const lastScannedRef = useRef<{ code: string; time: number }>({
    code: "",
    time: 0,
  });

  function submitCode(code: string) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    startTransition(async () => {
      const res = await scanTournamentAttendance(
        tournamentId,
        clean,
        scanModeRef.current,
        scanInfoRef.current
      );
      setLastResult(res);
    });
  }

  async function startCamera() {
    setCameraError(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const html5QrCode = new Html5Qrcode("tournament-qr-reader");
      scannerRef.current = html5QrCode;
      setCameraActive(true);

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        (decodedText: string) => {
          const now = Date.now();
          const prev = lastScannedRef.current;
          if (prev.code === decodedText && now - prev.time < 4000) {
            return;
          }
          lastScannedRef.current = { code: decodedText, time: now };
          submitCode(decodedText);
        },
        () => {}
      );
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        err instanceof Error
          ? err.message
          : "Unable to access camera. Use manual Participation ID input."
      );
    }
  }

  async function stopCamera() {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // Ignore stop errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  }

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!manualCode.trim()) return;
    submitCode(manualCode);
    setManualCode("");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
          {(
            [
              { value: "AUTO", label: "Auto (In / Out)" },
              { value: "PRESENT", label: "Check In" },
              { value: "CHECKED_OUT", label: "Check Out" },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setScanMode(item.value)}
              className={`rounded-lg px-3 py-1.5 transition ${
                scanMode === item.value
                  ? "bg-orange-600 text-white"
                  : "text-slate-600 hover:bg-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={scanInfo}
          onChange={(e) => setScanInfo(e.target.value)}
          placeholder="Optional info (e.g. Court 1 • Round 1)"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs focus:border-orange-500 focus:bg-white focus:outline-none sm:w-64"
        />
      </div>

      {lastResult && (
        <div
          className={`w-full rounded-xl border-2 p-4 ${
            lastResult.status === "SUCCESS"
              ? "border-emerald-500 bg-emerald-50 text-emerald-900"
              : "border-amber-500 bg-amber-50 text-amber-900"
          }`}
        >
          <div className="flex items-center gap-3">
            {lastResult.status === "SUCCESS" ? (
              lastResult.direction === "OUT" ? (
                <LogOut className="h-6 w-6 shrink-0 text-emerald-600" />
              ) : (
                <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
              )
            ) : (
              <AlertTriangle className="h-6 w-6 shrink-0 text-amber-600" />
            )}
            <div>
              <p className="text-sm font-bold">{lastResult.message}</p>
              {lastResult.status === "SUCCESS" && (
                <p className="text-xs opacity-85">
                  Fee Status: {lastResult.feePaid ? "Paid" : "Unpaid"}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
              Camera QR Pass Scanner
            </span>
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <CameraOff className="h-3.5 w-3.5" />
                Stop
              </button>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-700"
              >
                <Camera className="h-3.5 w-3.5" />
                Start Camera
              </button>
            )}
          </div>

          {cameraError && (
            <div className="mb-2 rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
              {cameraError}
            </div>
          )}

          <div
            id="tournament-qr-reader"
            className="min-h-[200px] w-full overflow-hidden rounded-lg border border-dashed border-slate-300 bg-white"
          />
        </div>

        <form
          onSubmit={handleManualSubmit}
          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4"
        >
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              <Keyboard className="h-4 w-4 text-orange-600" />
              Manual Participation ID Scan
            </div>
            <p className="mb-3 text-xs text-slate-500">
              Enter a participant&apos;s Participation ID (e.g.{" "}
              <span className="font-mono font-semibold">TP101</span>) to check
              them in or out.
            </p>
            <input
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Enter Participation ID (e.g. TP101)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-semibold uppercase focus:border-orange-500 focus:outline-none"
              required
            />
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4 text-orange-400" />
            {isPending ? "Scanning..." : "Record QR Scan"}
          </button>
        </form>
      </div>
    </div>
  );
}
