"use client";

import { Car, Check, HeartPulse, Phone, User, UserPlus } from "lucide-react";
import {
  arePhoneNumbersSame,
  BLOOD_GROUPS,
  type IceSuggestion,
  normalizePhoneTail,
} from "@/lib/vehicleIceHelper";

export function IceContactEditor({
  showIce,
  onToggleShowIce,
  bloodGroup,
  onChangeBloodGroup,
  contactName,
  onChangeContactName,
  contactPhone,
  onChangeContactPhone,
  driverPhone,
  suggestions,
}: {
  showIce: boolean;
  onToggleShowIce: (next: boolean) => void;
  bloodGroup: string;
  onChangeBloodGroup: (v: string) => void;
  contactName: string;
  onChangeContactName: (v: string) => void;
  contactPhone: string;
  onChangeContactPhone: (v: string) => void;
  driverPhone?: string | null;
  suggestions: IceSuggestion[];
}) {
  const isConflict = arePhoneNumbersSame(driverPhone, contactPhone);
  const currentIceTail = normalizePhoneTail(contactPhone);

  return (
    <div className="space-y-3.5 rounded-2xl border border-red-500/30 bg-gradient-to-b from-red-950/25 via-zinc-950/90 to-zinc-950 p-4">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-red-500/35 bg-red-500/15 text-red-300">
            <HeartPulse className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs font-extrabold tracking-wide text-white">
              Emergency (ICE) Contact
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
              Add a family member or trusted contact to reach in an emergency —{" "}
              <span className="font-semibold text-red-200">
                do not enter this vehicle driver&apos;s own contact number
              </span>
              .
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={showIce}
          onClick={() => onToggleShowIce(!showIce)}
          className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
            showIce ? "bg-red-500" : "bg-zinc-700"
          }`}
        >
          <span
            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
              showIce ? "translate-x-4" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      {showIce && (
        <div className="space-y-3.5 border-t border-zinc-800/80 pt-3.5">
          {/* Smart Quick-Pick Family / Other Vehicle Contacts */}
          {suggestions.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                Quick-Pick from Your Account
              </p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => {
                  const isSelected =
                    Boolean(currentIceTail) &&
                    currentIceTail === normalizePhoneTail(s.contactPhone);
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => {
                        onChangeContactName(s.contactName);
                        onChangeContactPhone(s.contactPhone);
                        if (s.bloodGroup) onChangeBloodGroup(s.bloodGroup);
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition ${
                        isSelected
                          ? "border-[#D4AF37] bg-[#D4AF37]/15 text-white"
                          : "border-zinc-800 bg-zinc-900/80 text-zinc-200 hover:border-[#D4AF37]/45 hover:bg-zinc-900"
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                          isSelected
                            ? "bg-[#D4AF37] text-zinc-950"
                            : "bg-zinc-800 text-[#D4AF37]"
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : s.sourceKind === "other_vehicle" ? (
                          <Car className="h-3.5 w-3.5" />
                        ) : (
                          <HeartPulse className="h-3.5 w-3.5" />
                        )}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-bold text-white">
                          {s.badgeLabel}
                        </span>
                        <span className="block font-mono text-[10px] text-zinc-400">
                          {s.contactPhone}
                        </span>
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => {
                    onChangeContactName("");
                    onChangeContactPhone("");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-zinc-700 bg-zinc-950/60 px-3 py-2 text-[11px] font-bold text-zinc-400 hover:border-zinc-500 hover:text-zinc-200"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Another contact</span>
                </button>
              </div>
            </div>
          )}

          {/* Clean Labeled Inputs */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                <User className="h-3 w-3 text-red-300" />
                <span>Family / Contact Name</span>
              </label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => onChangeContactName(e.target.value)}
                placeholder="e.g. Dad, Mom, Spouse"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 outline-none transition focus:border-[#D4AF37]/70 focus:ring-2 focus:ring-[#D4AF37]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                <Phone className="h-3 w-3 text-red-300" />
                <span>Emergency Phone</span>
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => onChangeContactPhone(e.target.value)}
                placeholder="10-digit family number"
                className={`w-full rounded-xl border bg-zinc-900/90 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 outline-none transition ${
                  isConflict
                    ? "border-red-500 ring-2 ring-red-500/20"
                    : "border-zinc-800 focus:border-[#D4AF37]/70 focus:ring-2 focus:ring-[#D4AF37]/15"
                }`}
              />
            </div>
          </div>

          {isConflict && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/12 px-3 py-2 text-[11px] font-semibold text-red-300">
              This matches the vehicle driver&apos;s contact number. Please
              enter a different family member or friend&apos;s number for
              emergencies.
            </div>
          )}

          {/* Blood Group Quick-Select Pills */}
          <div>
            <label className="mb-1.5 block text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
              Driver Blood Group (Optional)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {BLOOD_GROUPS.map((bg) => {
                const active = bloodGroup.trim().toUpperCase() === bg;
                return (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => onChangeBloodGroup(active ? "" : bg)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition ${
                      active
                        ? "border-red-400 bg-red-500/25 text-red-100"
                        : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                    }`}
                  >
                    {bg}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
