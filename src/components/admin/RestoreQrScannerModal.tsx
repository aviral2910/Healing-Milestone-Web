"use client";

import { useState } from "react";
import { Scanner } from "@yudiel/react-qr-scanner";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ScanLine,
  X,
} from "lucide-react";

function extractRestoreCode(raw: string): string {
  const s = (raw || "").trim();
  if (!s) return "";
  const m = s.match(/\/tag\/([A-Za-z0-9_-]+)/i);
  if (m) return m[1].trim().toUpperCase();
  return s.replace(/[^A-Za-z0-9_-]/g, "").toUpperCase();
}

export function RestoreQrScannerModal({
  open,
  restoring,
  onClose,
  onRestoreCodes,
}: {
  open: boolean;
  restoring: boolean;
  onClose: () => void;
  onRestoreCodes: (codes: string[]) => Promise<void>;
}) {
  const [cameraActive, setCameraActive] = useState(true);
  const [queuedCodes, setQueuedCodes] = useState<string[]>([]);
  const [manualInput, setManualInput] = useState("");
  const [notice, setNotice] = useState<{
    kind: "added" | "duplicate" | "error";
    text: string;
  } | null>(null);

  if (!open) return null;

  const addCodeToQueue = (raw: string) => {
    const code = extractRestoreCode(raw);
    if (!code) {
      setCameraActive(false);
      setNotice({ kind: "error", text: "Could not read a valid QR tag code." });
      return;
    }
    setCameraActive(false);
    if (queuedCodes.includes(code)) {
      setNotice({
        kind: "duplicate",
        text: `${code} is already in the restore list (duplicate skipped).`,
      });
      return;
    }
    setQueuedCodes((prev) => [code, ...prev]);
    setManualInput("");
    setNotice({
      kind: "added",
      text: `Added ${code} to restore list.`,
    });
  };

  const handleRestoreAll = async () => {
    if (queuedCodes.length === 0 || restoring) return;
    await onRestoreCodes(queuedCodes);
    setQueuedCodes([]);
    setNotice(null);
    setCameraActive(true);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#D4AF37]/40 bg-zinc-950 p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-white">
                Scan QRs to Restore
              </h3>
              <span className="rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[10px] font-bold text-[#F2D779]">
                {queuedCodes.length} queued
              </span>
            </div>
            <p className="mt-0.5 text-xs text-zinc-400">
              Scan each printed sticker to add it to the list (duplicates are
              automatically skipped), then restore all at once.
            </p>
          </div>
          <button
            type="button"
            disabled={restoring}
            onClick={onClose}
            className="rounded-full p-1 text-zinc-400 hover:bg-zinc-900 hover:text-white disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {cameraActive && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-800 bg-black">
            <Scanner
              onScan={(detected) => {
                const val = detected?.[0]?.rawValue;
                if (val) addCodeToQueue(val);
              }}
            />
          </div>
        )}

        {notice && (
          <div className="mt-4 space-y-2.5">
            <div
              className={`flex items-center gap-2 rounded-2xl border p-3 text-xs font-bold ${
                notice.kind === "added"
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                  : notice.kind === "duplicate"
                    ? "border-sky-500/40 bg-sky-500/15 text-sky-200"
                    : "border-red-500/40 bg-red-500/15 text-red-200"
              }`}
            >
              {notice.kind === "added" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
              )}
              <span>{notice.text}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setCameraActive(true);
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#D4AF37]/50 bg-[#D4AF37]/15 px-4 py-2 text-xs font-extrabold text-[#F2D779] hover:bg-[#D4AF37]/25"
            >
              <ScanLine className="h-4 w-4" />
              <span>Scan Next QR</span>
            </button>
          </div>
        )}

        {/* Queued Restore List */}
        <div className="mt-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-zinc-300">
              Restore List ({queuedCodes.length})
            </span>
            {queuedCodes.length > 0 && (
              <button
                type="button"
                onClick={() => setQueuedCodes([])}
                className="text-[10px] font-semibold text-zinc-400 hover:text-red-400"
              >
                Clear All
              </button>
            )}
          </div>
          {queuedCodes.length === 0 ? (
            <p className="mt-1.5 text-[11px] text-zinc-500">
              No codes scanned yet. Point your camera at a printed QR sticker.
            </p>
          ) : (
            <div className="mt-2 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
              {queuedCodes.map((code) => (
                <span
                  key={code}
                  className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-1 font-mono text-[11px] font-bold text-[#F2D779]"
                >
                  <span>{code}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setQueuedCodes((prev) => prev.filter((c) => c !== code))
                    }
                    className="text-zinc-400 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Manual code entry fallback */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addCodeToQueue(manualInput);
          }}
          className="mt-3 flex gap-2"
        >
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder="Or type/paste QR code (HM...)"
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-xs text-white placeholder-zinc-500 focus:border-[#D4AF37] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!manualInput.trim()}
            className="rounded-xl bg-zinc-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-700 disabled:opacity-40"
          >
            Add
          </button>
        </form>

        <div className="mt-4 border-t border-zinc-800 pt-4">
          <button
            type="button"
            disabled={queuedCodes.length === 0 || restoring}
            onClick={() => void handleRestoreAll()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#D4AF37] px-5 py-2.5 text-xs font-extrabold text-zinc-950 transition hover:bg-[#e8c755] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {restoring ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Restoring {queuedCodes.length} Codes...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  Restore All {queuedCodes.length} Code
                  {queuedCodes.length === 1 ? "" : "s"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
