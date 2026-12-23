/**
 * DeadlineTimer  — live countdown to a payment verification deadline.
 * Updates every second. Shows urgency colour based on time remaining.
 *
 * Props:
 *   deadline  string | Date  — ISO string or Date object
 *   compact   bool           — single-line pill (for tables)
 *   className string
 */
import { useState, useEffect } from "react";
import { Clock, AlertCircle, CheckCircle, XCircle } from "lucide-react";

function msLeft(deadline) {
  return new Date(deadline).getTime() - Date.now();
}

function fmt(ms) {
  if (ms <= 0) return { h: 0, m: 0, s: 0 };
  const total = Math.floor(ms / 1000);
  return {
    h: Math.floor(total / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}

function pad(n) { return String(n).padStart(2, "0"); }

export default function DeadlineTimer({ deadline, compact = false, className = "" }) {
  const [ms, setMs] = useState(() => msLeft(deadline));

  useEffect(() => {
    if (!deadline) return;
    setMs(msLeft(deadline));
    const id = setInterval(() => setMs(msLeft(deadline)), 1000);
    return () => clearInterval(id);
  }, [deadline]);

  if (!deadline) return null;

  const expired = ms <= 0;
  const { h, m, s } = fmt(ms);

  // Urgency levels
  const urgent   = !expired && ms < 3 * 3600 * 1000;   // < 3 h
  const warning  = !expired && ms < 12 * 3600 * 1000;  // < 12 h

  const color = expired ? "text-red-700 bg-red-100 border-red-300"
              : urgent  ? "text-orange-700 bg-orange-100 border-orange-300"
              : warning ? "text-amber-700  bg-amber-100  border-amber-300"
              :           "text-blue-700   bg-blue-100   border-blue-200";

  const icon = expired
    ? <XCircle   size={compact ? 12 : 16} className="flex-shrink-0 text-red-500" />
    : urgent
    ? <AlertCircle size={compact ? 12 : 16} className="flex-shrink-0 text-orange-500 animate-pulse" />
    : <Clock     size={compact ? 12 : 16} className="flex-shrink-0" />;

  if (compact) {
    return (
      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-bold ${color} ${className}`}>
        {icon}
        {expired
          ? "Expired"
          : `${h}h ${pad(m)}m ${pad(s)}s`}
      </span>
    );
  }

  return (
    <div className={`flex items-start gap-3 rounded-2xl border-2 p-4 ${color} ${className}`}>
      <div className="flex-shrink-0 mt-0.5">{icon}</div>
      <div className="flex-1 min-w-0">
        {expired ? (
          <>
            <p className="font-black text-sm">Verification deadline passed</p>
            <p className="text-xs mt-0.5 font-medium opacity-80">
              The owner did not verify within 24 hours. Contact support if needed.
            </p>
          </>
        ) : (
          <>
            <p className="font-black text-sm flex items-center gap-2">
              Owner must verify within:
              <span className={`font-mono text-lg ${urgent ? "animate-pulse" : ""}`}>
                {pad(h)}:{pad(m)}:{pad(s)}
              </span>
            </p>
            <p className="text-xs mt-0.5 font-medium opacity-80">
              {urgent
                ? "⚠️ Less than 3 hours left — the owner will be notified urgently."
                : warning
                ? "⏳ Under 12 hours remaining for the owner to verify."
                : "✅ Your payment is under review. You'll be notified immediately once verified."}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
