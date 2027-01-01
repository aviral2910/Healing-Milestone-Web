import { PhoneCall } from "lucide-react";
import {
  buildSupportCallUrl,
  SUPPORT_CALL_DISPLAY,
  SUPPORT_HOURS,
} from "@/lib/supportConfig";

interface TagCallHelpLineProps {
  label?: string;
  showHours?: boolean;
  className?: string;
}

export function TagCallHelpLine({
  label = "Need help setting up your tag?",
  showHours = true,
  className = "",
}: TagCallHelpLineProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[11.5px] text-zinc-400 ${className}`}
    >
      <span>{label}</span>
      <a
        href={buildSupportCallUrl()}
        className="inline-flex items-center gap-1 font-bold text-[#F5DC84] underline-offset-4 transition hover:text-white hover:underline"
      >
        <PhoneCall className="h-3 w-3 shrink-0" />
        <span>Call {SUPPORT_CALL_DISPLAY}</span>
      </a>
      {showHours && (
        <span className="text-[10.5px] text-zinc-500">({SUPPORT_HOURS})</span>
      )}
    </div>
  );
}
