"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Keyboard,
  LogIn,
  LogOut,
} from "lucide-react";
import {
  recordAttendanceScan,
  manualCheckOut,
  type ScanResult,
} from "@/actions/attendance";
import { formatDate, formatDateTime, formatDuration } from "@/lib/utils";

export interface RecentScanRow {
  id: string;
  scannedAt: string;
  checkOutAt: string | null;
  durationMinutes: number | null;
  scanStatus: string;
  studentName: string;
  regNo: string;
}

export function QrScannerClient({
  recentScans,
}: {
  recentScans: RecentScanRow[];
}) {
  const [scanMode, setScanMode] = useState<"AUTO" | "IN" | "OUT">("AUTO");
  const [onlyInsideCourt, setOnlyInsideCourt] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualRegNo, setManualRegNo] = useState("");
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const scanModeRef = useRef<"AUTO" | "IN" | "OUT">("AUTO");
  scanModeRef.current = scanMode;

  const scannerRef = useRef<{ stop: () => Promise<void>; clear: () => void } | null>(
    null
  );
  const lastScannedCodeRef = useRef<{ code: string; time: number }>({
    code: "",
    time: 0,
  });

  function submitCode(code: string) {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    startTransition(async () => {
      const res = await recordAttendanceScan(clean, scanModeRef.current);
      setLastResult(res);
    });
  }

  async function startCamera() {
    setCameraError(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const html5QrCode = new Html5Qrcode("qr-reader");
      scannerRef.current = html5QrCode;
      setCameraActive(true);

      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText: string) => {
          const now = Date.now();
          const prev = lastScannedCodeRef.current;
          if (prev.code === decodedText && now - prev.time < 4000) {
            return;
          }
          lastScannedCodeRef.current = { code: decodedText, time: now };
          submitCode(decodedText);
        },
        () => {}
      );
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        err instanceof Error
          ? err.message
          : "Unable to access camera. Use manual fallback below."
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
    if (!manualRegNo.trim()) return;
    submitCode(manualRegNo);
    setManualRegNo("");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            QR In / Out Attendance Scanner
          </h1>
          <p className="text-sm text-slate-500">
            Scan once to Check In, scan again to Check Out and record court
            time.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold shadow-sm">
          {(
            [
              { value: "AUTO", label: "Auto (In / Out)" },
              { value: "IN", label: "Check In" },
              { value: "OUT", label: "Check Out" },
            ] as const
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setScanMode(item.value)}
              className={`rounded-lg px-3 py-1.5 transition ${
                scanMode === item.value
                  ? "bg-orange-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Full-width Immediate Status Alert */}
      {lastResult && (
        <div
          className={`w-full rounded-2xl border-2 p-5 shadow-sm ${
            lastResult.status === "SUCCESS"
              ? "border-emerald-500 bg-emerald-50 text-emerald-900"
              : lastResult.status === "EXPIRED"
                ? "border-rose-500 bg-rose-50 text-rose-900"
                : "border-amber-500 bg-amber-50 text-amber-900"
          }`}
        >
          <div className="flex items-start gap-3.5">
            {lastResult.status === "SUCCESS" ? (
              lastResult.direction === "OUT" ? (
                <LogOut className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-7 w-7 shrink-0 text-emerald-600" />
              )
            ) : lastResult.status === "EXPIRED" ? (
              <XCircle className="mt-0.5 h-7 w-7 shrink-0 text-rose-600" />
            ) : (
              <AlertTriangle className="mt-0.5 h-7 w-7 shrink-0 text-amber-600" />
            )}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold">{lastResult.message}</span>
                {lastResult.regNo && (
                  <span className="rounded-md bg-white/80 px-2 py-0.5 font-mono text-xs font-bold">
                    {lastResult.regNo}
                  </span>
                )}
              </div>
              {lastResult.validUntil && (
                <p className="mt-1 text-sm opacity-90">
                  Membership Valid Until: {formatDate(lastResult.validUntil)}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Camera Scanner Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Camera QR Scanner
            </h2>
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                <CameraOff className="h-4 w-4" />
                Stop Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
              >
                <Camera className="h-4 w-4" />
                Start Camera
              </button>
            )}
          </div>

          {cameraError && (
            <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              {cameraError}
            </div>
          )}

          <div
            id="qr-reader"
            className="min-h-[260px] w-full overflow-hidden rounded-xl border border-dashed border-slate-300 bg-slate-50"
          />
        </div>

        {/* Manual Fallback Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-orange-600" />
            <h2 className="text-base font-bold text-slate-900">
              Manual Fallback Check-In / Out
            </h2>
          </div>
          <p className="mb-4 text-sm text-slate-500">
            Type the student&apos;s Registration Number if the camera is
            unavailable or damaged.
          </p>

          <form onSubmit={handleManualSubmit} className="space-y-3">
            <input
              type="text"
              value={manualRegNo}
              onChange={(e) => setManualRegNo(e.target.value)}
              placeholder="Enter Reg No (e.g. BC101)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-base font-semibold uppercase text-slate-900 placeholder:normal-case focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              required
            />
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4 text-orange-400" />
              {isPending
                ? "Recording..."
                : scanMode === "OUT"
                  ? "Mark Check-Out"
                  : scanMode === "IN"
                    ? "Mark Check-In"
                    : "Record In / Out Scan"}
            </button>
          </form>
        </div>
      </div>

      {/* Recent Scans */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-slate-900">
            Recent In / Out Attendance Logs
          </h2>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setOnlyInsideCourt(false)}
              className={`rounded-lg px-3 py-1 transition ${
                !onlyInsideCourt
                  ? "bg-zinc-900 text-white"
                  : "text-slate-600 hover:bg-slate-200"
              }`}
            >
              All ({recentScans.length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyInsideCourt(true)}
              className={`rounded-lg px-3 py-1 transition ${
                onlyInsideCourt
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:bg-slate-200"
              }`}
            >
              Inside Court Only (
              {
                recentScans.filter(
                  (s) => s.scanStatus === "SUCCESS" && !s.checkOutAt
                ).length
              }
              )
            </button>
          </div>
        </div>

        {(() => {
          const displayedScans = onlyInsideCourt
            ? recentScans.filter(
                (s) => s.scanStatus === "SUCCESS" && !s.checkOutAt
              )
            : recentScans;

          if (displayedScans.length === 0) {
            return (
              <p className="py-6 text-center text-sm text-slate-500">
                {onlyInsideCourt
                  ? "No students currently inside the court."
                  : "No scans logged yet."}
              </p>
            );
          }

          return (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="pb-2.5 pr-3">Student</th>
                  <th className="pb-2.5 pr-3">Check-In</th>
                  <th className="pb-2.5 pr-3">Check-Out</th>
                  <th className="pb-2.5 pr-3">Duration</th>
                  <th className="pb-2.5 pr-3">Status</th>
                  <th className="pb-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayedScans.map((scan) => (
                  <tr key={scan.id}>
                    <td className="py-2.5 pr-3">
                      <span className="font-semibold text-slate-900">
                        {scan.studentName}
                      </span>
                      <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                        {scan.regNo}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-slate-700">
                      {formatDateTime(scan.scannedAt)}
                    </td>
                    <td className="py-2.5 pr-3 text-xs text-slate-600">
                      {scan.checkOutAt
                        ? formatDateTime(scan.checkOutAt)
                        : scan.scanStatus === "SUCCESS"
                          ? "On Court"
                          : "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-xs font-semibold text-slate-800">
                      {scan.durationMinutes != null
                        ? formatDuration(scan.durationMinutes)
                        : "—"}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          scan.scanStatus === "SUCCESS"
                            ? "bg-emerald-100 text-emerald-800"
                            : scan.scanStatus === "EXPIRED"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {scan.scanStatus}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      {scan.scanStatus === "SUCCESS" && !scan.checkOutAt && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              await manualCheckOut(scan.id);
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-orange-700 disabled:opacity-60"
                        >
                          <LogOut className="h-3 w-3" />
                          Check Out
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          );
        })()}
      </div>
    </div>
  );
}
