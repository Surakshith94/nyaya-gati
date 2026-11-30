"use client";

import { useEffect, useState } from "react";
import { formatIndianDateTimeIST, formatIndianNumber } from "@/lib/indianFormat";

interface CommandHeaderProps {
  role: string | null;
  username?: string;
  totalCasesCount: number;
  queueCount: number;
  onLogout?: () => void;
}

export default function CommandHeader({
  role,
  username,
  totalCasesCount,
  queueCount,
  onLogout,
}: CommandHeaderProps) {
  const [istClock, setIstClock] = useState<string>(() =>
    formatIndianDateTimeIST(new Date())
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setIstClock(formatIndianDateTimeIST(new Date()));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="nyaya-panel rounded-2xl p-5 sm:p-6 mb-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-800/90 pb-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="h-12 w-12 shrink-0 rounded-xl bg-gradient-to-br from-amber-500/25 via-slate-900 to-cyan-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shadow-inner">
            <span className="text-lg font-bold tracking-tight">⚖</span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-400">
                Bharat Judicial Telemetry · Nyaya-Gati
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Docket Sync
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-slate-50 mt-1">
              Indian Judicial Command Center
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Cause-list prioritization, bench slot orchestration, timeline forecasting &amp; judicial audit intelligence
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-slate-900/90 border border-slate-800 px-3.5 py-2 text-right">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Indian Standard Time
            </div>
            <div className="text-xs sm:text-sm font-mono font-medium text-cyan-300 mt-0.5">
              {istClock}
            </div>
          </div>

          {role && (
            <div className="flex items-center gap-2.5 rounded-xl bg-slate-900/90 border border-amber-500/30 px-3.5 py-2">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300/80">
                  Bench / Officer Role
                </div>
                <div className="text-xs sm:text-sm font-semibold text-amber-300">
                  {role}
                  {username ? ` · ${username}` : ""}
                </div>
              </div>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="ml-2 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-rose-400/50 hover:text-rose-200 transition cursor-pointer"
                >
                  Sign Out
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {role && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-4">
          <div className="nyaya-telemetry-card rounded-xl p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Active Docket Matters
            </div>
            <div className="text-xl font-semibold text-slate-50 mt-1 tabular-nums">
              {formatIndianNumber(totalCasesCount)}
            </div>
            <div className="text-xs text-cyan-300/80 mt-0.5">
              Indexed across civil &amp; criminal benches
            </div>
          </div>

          <div className="nyaya-telemetry-card rounded-xl p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Cause List Priority Queue
            </div>
            <div className="text-xl font-semibold text-amber-300 mt-1 tabular-nums">
              {formatIndianNumber(queueCount)}
            </div>
            <div className="text-xs text-amber-200/75 mt-0.5">
              Ranked by urgency, merit, priority &amp; risk
            </div>
          </div>

          <div className="nyaya-telemetry-card rounded-xl p-3.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Locale &amp; Jurisdictional Standard
            </div>
            <div className="text-base font-semibold text-emerald-300 mt-1">
              DD/MM/YYYY · IST · ₹ INR
            </div>
            <div className="text-xs text-slate-400 mt-0.5">
              Human-readable matter titles enabled
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
