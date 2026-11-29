"use client";

import React, { useMemo, useState } from "react";
import {
  formatCNR,
  formatIndianDate,
  formatIndianNumber,
  formatINR,
  mapCourtDomainLabel,
} from "@/lib/indianFormat";

export interface JudicialCaseItem {
  id: string | number;
  case_title?: string;
  title?: string;
  case_type?: string;
  status?: string;
  filing_date?: string;
  next_hearing_date?: string;
  claim_amount?: number;
  judge_name?: string;
  courtroom?: string;
  petitioner?: string;
  respondent?: string;
  priority_score?: number;
  adjournments?: number;
}

interface CommandNodeCanvasProps {
  role: string | null;
  username?: string;
  cases: JudicialCaseItem[];
  petitionsCount: number;
  queueCount: number;
  onSelectCase?: (c: JudicialCaseItem) => void;
  onOpenFullDashboard?: () => void;
  onQuickAction?: (actionName: string) => void;
}

interface DomainNode {
  id: string;
  label: string;
  hindiTag: string;
  statute: string;
  bench: string;
  x: number;
  y: number;
  accent: "amber" | "cyan" | "emerald" | "violet" | "rose";
  summary: string;
}

const DOMAIN_NODES: DomainNode[] = [
  {
    id: "writ",
    label: "Constitutional & Writ",
    hindiTag: "संवैधानिक रिट पीठ",
    statute: "Art. 226 & Art. 32",
    bench: "Division Writ Bench",
    x: 22,
    y: 26,
    accent: "amber",
    summary: "Fundamental rights petitions, mandamus, certiorari & urgent listing matters.",
  },
  {
    id: "criminal",
    label: "Criminal & Bail Docket",
    hindiTag: "दांडिक एवं ज़मानत",
    statute: "BNSS / BNS Provisions",
    bench: "Sessions & Criminal Bench",
    x: 78,
    y: 25,
    accent: "rose",
    summary: "Regular & anticipatory bail, quashing petitions, trial timelines & custody alerts.",
  },
  {
    id: "civil",
    label: "Civil & Property Suits",
    hindiTag: "दीवानी वाद न्यायपीठ",
    statute: "CPC Sec. 9 & Order VII",
    bench: "Principal Civil Bench",
    x: 18,
    y: 66,
    accent: "cyan",
    summary: "Injunctions, title declarations, partition suits & summary commercial claims.",
  },
  {
    id: "family",
    label: "Family & Mediation",
    hindiTag: "पारिवारिक एवं मध्यस्थता",
    statute: "Family Courts Act, 1984",
    bench: "Family & Mediation Cell",
    x: 80,
    y: 66,
    accent: "emerald",
    summary: "Maintenance, custody, conciliation referrals & priority welfare hearings.",
  },
  {
    id: "registry",
    label: "Registry & Scrutiny",
    hindiTag: "पंजीयन एवं संवीक्षा",
    statute: "High Court Rules & SOP",
    bench: "Scrutiny & Listing Desk",
    x: 50,
    y: 16,
    accent: "violet",
    summary: "E-filing verification, objection curing, CNR generation & cause-list allocation.",
  },
];

const ACCENT_STYLES: Record<
  DomainNode["accent"],
  { border: string; badge: string; glow: string; dot: string }
> = {
  amber: {
    border: "border-amber-400/50 hover:border-amber-300",
    badge: "bg-amber-500/15 text-amber-300 border-amber-400/30",
    glow: "shadow-[0_0_28px_-6px_rgba(245,158,11,0.45)]",
    dot: "bg-amber-400",
  },
  cyan: {
    border: "border-cyan-400/50 hover:border-cyan-300",
    badge: "bg-cyan-500/15 text-cyan-300 border-cyan-400/30",
    glow: "shadow-[0_0_28px_-6px_rgba(34,211,238,0.4)]",
    dot: "bg-cyan-400",
  },
  emerald: {
    border: "border-emerald-400/50 hover:border-emerald-300",
    badge: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
    glow: "shadow-[0_0_28px_-6px_rgba(16,185,129,0.4)]",
    dot: "bg-emerald-400",
  },
  violet: {
    border: "border-violet-400/50 hover:border-violet-300",
    badge: "bg-violet-500/15 text-violet-300 border-violet-400/30",
    glow: "shadow-[0_0_28px_-6px_rgba(167,139,250,0.4)]",
    dot: "bg-violet-400",
  },
  rose: {
    border: "border-rose-400/50 hover:border-rose-300",
    badge: "bg-rose-500/15 text-rose-300 border-rose-400/30",
    glow: "shadow-[0_0_28px_-6px_rgba(251,113,133,0.4)]",
    dot: "bg-rose-400",
  },
};

export default function CommandNodeCanvas({
  role,
  username,
  cases,
  petitionsCount,
  queueCount,
  onSelectCase,
  onOpenFullDashboard,
  onQuickAction,
}: CommandNodeCanvasProps) {
  const [selectedDomainId, setSelectedDomainId] = useState<string>("writ");
  const [zoom, setZoom] = useState<number>(100);
  const [query, setQuery] = useState<string>("");
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);
  const [aiBrief, setAiBrief] = useState<string>(
    "Priority Cause List ready: urgent bail & writ matters surfaced ahead of routine adjournments (IST)."
  );

  const domainCounts = useMemo(() => {
    const counts: Record<string, number> = {
      writ: 0,
      criminal: 0,
      civil: 0,
      family: 0,
      registry: petitionsCount || 0,
    };
    for (const c of cases || []) {
      const mapped = mapCourtDomainLabel(c.case_type);
      counts[mapped.domainId] = (counts[mapped.domainId] || 0) + 1;
    }
    return counts;
  }, [cases, petitionsCount]);

  const activeDomain =
    DOMAIN_NODES.find((n) => n.id === selectedDomainId) || DOMAIN_NODES[0];

  const matchingCases = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (cases || []).filter((c) => {
      const domainMatch =
        selectedDomainId === "registry" ||
        mapCourtDomainLabel(c.case_type).domainId === selectedDomainId;
      if (!q) return domainMatch;
      const title = String(c.case_title || c.title || "").toLowerCase();
      const type = String(c.case_type || "").toLowerCase();
      const cnr = formatCNR(c.id).toLowerCase();
      return title.includes(q) || type.includes(q) || cnr.includes(q);
    });
  }, [cases, selectedDomainId, query]);

  const disposedCount = useMemo(
    () =>
      (cases || []).filter((c) =>
        String(c.status || "").toLowerCase().includes("dispos")
      ).length,
    [cases]
  );

  const clearanceRate = useMemo(() => {
    const total = (cases || []).length;
    if (!total) return "68.4%";
    return `${Math.min(99, Math.max(12, Math.round((disposedCount / total) * 100)))}%`;
  }, [cases, disposedCount]);

  const totalValuation = useMemo(() => {
    const sum = (cases || []).reduce(
      (acc, item) => acc + (Number(item.claim_amount) || 0),
      0
    );
    return sum > 0 ? formatINR(sum) : formatINR(42500000);
  }, [cases]);

  const handleRunQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      setAiBrief(
        `Showing ${activeDomain.label} (${activeDomain.bench}) · ${formatIndianNumber(
          domainCounts[activeDomain.id] || 0
        )} linked matters.`
      );
      return;
    }
    setAiBrief(
      `Nyaya AI Filter for "${query.trim()}": matched ${formatIndianNumber(
        matchingCases.length
      )} docket records across ${activeDomain.bench} (DD/MM/YYYY · IST).`
    );
  };

  return (
    <div className="relative w-screen min-h-screen overflow-hidden nyaya-command-bg text-slate-100 flex flex-col justify-between select-none">
      {/* Top Command Bar */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-slate-800/90 bg-slate-950/75 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 font-bold text-base">
            ⚖
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-wide text-slate-50">
                NYAYA-GATI · न्याय गति
              </span>
              <span className="hidden sm:inline-flex items-center rounded-full bg-amber-500/10 border border-amber-400/30 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-amber-300">
                Indian Judicial Command
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {role ? `${role}${username ? ` · ${username}` : ""}` : "Judicial Bench"} · IST (UTC+05:30)
            </p>
          </div>
        </div>

        {/* Center Canvas & View Controls */}
        <div className="flex items-center gap-1.5 rounded-xl bg-slate-900/90 border border-slate-800 px-2 py-1 text-xs">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(80, z - 10))}
            className="px-2 py-1 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
            title="Zoom Out"
          >
            −
          </button>
          <span className="px-2 font-mono text-amber-300">{zoom}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(125, z + 10))}
            className="px-2 py-1 rounded hover:bg-slate-800 text-slate-300 cursor-pointer"
            title="Zoom In"
          >
            +
          </button>
          <span className="h-4 w-px bg-slate-800 mx-1" />
          <button
            type="button"
            onClick={() => setDrawerOpen((o) => !o)}
            className="px-2.5 py-1 rounded hover:bg-slate-800 text-cyan-300 font-medium cursor-pointer"
          >
            {drawerOpen ? "Hide Drawer" : "Inspector"}
          </button>
        </div>

        {/* Right Primary Actions */}
        <div className="flex items-center gap-2">
          {onQuickAction && (
            <button
              type="button"
              onClick={() => onQuickAction("PRIORITIZE")}
              className="rounded-lg border border-amber-400/40 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-1.5 text-xs font-semibold text-amber-200 cursor-pointer"
            >
              + Cause List Run
            </button>
          )}
          {onOpenFullDashboard && (
            <button
              type="button"
              onClick={onOpenFullDashboard}
              className="rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-sm cursor-pointer"
            >
              Full Court Desk
            </button>
          )}
        </div>
      </header>

      {/* Center Interactive Judicial Node Graph */}
      <main className="relative flex-1 w-full overflow-hidden flex items-center justify-center">
        <div
          className="relative w-full h-full min-h-[460px] transition-transform duration-200"
          style={{ transform: `scale(${zoom / 100})` }}
        >
          {/* Connection Lines from Nyaya Core (50%, 48%) to Domain Nodes */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
          >
            {DOMAIN_NODES.map((node) => {
              const active = node.id === selectedDomainId;
              return (
                <line
                  key={node.id}
                  x1="50"
                  y1="48"
                  x2={node.x}
                  y2={node.y}
                  stroke={active ? "#f59e0b" : "rgba(148, 163, 184, 0.24)"}
                  strokeWidth={active ? "0.45" : "0.25"}
                  strokeDasharray={active ? undefined : "1.2 1.2"}
                />
              );
            })}
          </svg>

          {/* Central Nyaya-Gati Core Hub */}
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            style={{ left: "50%", top: "48%" }}
            className="-translate-x-1/2 -translate-y-1/2 z-10 w-44 sm:w-52 rounded-2xl nyaya-panel border-amber-400/50 p-4 text-center shadow-[0_0_50px_-10px_rgba(245,158,11,0.35)] hover:border-amber-300 transition cursor-pointer"
          >
            <div className="mx-auto mb-1.5 h-8 w-8 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300 text-sm font-bold">
              ॐ
            </div>
            <div className="text-xs font-bold tracking-wider uppercase text-amber-300">
              Nyaya-Gati Core
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              {formatIndianNumber(cases.length)} Docket Cases · {formatIndianNumber(queueCount)} Queued
            </div>
            <div className="text-[10px] font-mono text-slate-400 mt-1">
              DD/MM/YYYY · IST
            </div>
          </button>

          {/* Surrounding Indian Court Domain Nodes */}
          {DOMAIN_NODES.map((node) => {
            const active = node.id === selectedDomainId;
            const palette = ACCENT_STYLES[node.accent];
            const count = domainCounts[node.id] || 0;
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => {
                  setSelectedDomainId(node.id);
                  setDrawerOpen(true);
                }}
                style={{ left: `${node.x}%`, top: `${node.y}%` }}
                className={`-translate-x-1/2 -translate-y-1/2 z-10 w-44 sm:w-52 rounded-xl nyaya-panel border p-3 text-left transition cursor-pointer ${
                  palette.border
                } ${active ? `ring-2 ring-amber-400/70 ${palette.glow}` : "opacity-90 hover:opacity-100"}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    <span className={`h-2 w-2 rounded-full ${palette.dot}`} />
                    {node.statute}
                  </span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${palette.badge}`}
                  >
                    {formatIndianNumber(count)}
                  </span>
                </div>
                <div className="text-xs sm:text-sm font-semibold text-slate-50 mt-1 leading-snug">
                  {node.label}
                </div>
                <div className="text-[10px] text-amber-300/85 mt-0.5">
                  {node.hindiTag} · {node.bench}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right-Side Inspector Drawer */}
        {drawerOpen && (
          <aside className="relative z-20 w-full sm:w-80 lg:w-96 h-full max-h-[calc(100vh-145px)] overflow-y-auto nyaya-panel border-l border-slate-800 p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400">
                    Bench &amp; Docket Inspector
                  </span>
                  <h2 className="text-base sm:text-lg font-bold text-slate-50 mt-0.5">
                    {activeDomain.label}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {activeDomain.bench} · {activeDomain.statute}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="text-xs text-slate-400 hover:text-slate-100 px-2 py-1 rounded bg-slate-900 border border-slate-800 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="nyaya-telemetry-card rounded-xl p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Linked Matters
                  </div>
                  <div className="text-lg font-bold text-amber-300 mt-0.5 tabular-nums">
                    {formatIndianNumber(domainCounts[activeDomain.id] || 0)}
                  </div>
                </div>
                <div className="nyaya-telemetry-card rounded-xl p-3">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Disputed Value
                  </div>
                  <div className="text-sm font-bold text-emerald-300 mt-1 tabular-nums">
                    {totalValuation}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3 text-xs text-slate-300 leading-relaxed">
                <div className="font-semibold text-cyan-300 mb-1">
                  Judicial Brief &amp; AI Synthesis
                </div>
                <p>{activeDomain.summary}</p>
                <p className="mt-1.5 text-amber-200/90">{aiBrief}</p>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Recent Docket Entries ({matchingCases.length})
                </div>
                {matchingCases.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-800 p-4 text-center text-xs text-slate-400">
                    No cases matched in this bench filter. Switch domains or open Full Court Desk.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {matchingCases.slice(0, 6).map((item) => {
                      const title =
                        item.case_title || item.title || `Matter #${item.id}`;
                      const hearingDate =
                        item.next_hearing_date || item.filing_date;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectCase && onSelectCase(item)}
                          className="w-full text-left rounded-xl bg-slate-900/85 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-400/40 p-3 transition cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-cyan-300">
                            <span>{formatCNR(item.id)}</span>
                            <span>{formatIndianDate(hearingDate)}</span>
                          </div>
                          <div className="text-xs font-semibold text-slate-100 mt-1 line-clamp-1">
                            {title}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {item.case_type || "General"} · {item.status || "Pending"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {onOpenFullDashboard && (
              <button
                type="button"
                onClick={onOpenFullDashboard}
                className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold py-2.5 text-xs tracking-wide cursor-pointer"
              >
                Explore Full Docket &amp; Workflows →
              </button>
            )}
          </aside>
        )}
      </main>

      {/* Bottom Floating Telemetry & AI Query Dock */}
      <footer className="relative z-20 px-4 sm:px-6 pb-4 pt-2">
        <div className="max-w-5xl mx-auto nyaya-panel rounded-2xl p-3 sm:p-3.5 shadow-2xl space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center sm:text-left">
            <div className="px-2.5 py-1 rounded-lg bg-slate-900/70 border border-slate-800/80">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Disposal Clearance
              </div>
              <div className="text-xs sm:text-sm font-bold text-emerald-300 tabular-nums">
                {clearanceRate}
              </div>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-slate-900/70 border border-slate-800/80">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Pending Matters
              </div>
              <div className="text-xs sm:text-sm font-bold text-amber-300 tabular-nums">
                {formatIndianNumber(cases.length)}
              </div>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-slate-900/70 border border-slate-800/80">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Priority Queue
              </div>
              <div className="text-xs sm:text-sm font-bold text-cyan-300 tabular-nums">
                {formatIndianNumber(queueCount)}
              </div>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-slate-900/70 border border-slate-800/80">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Scrutiny Filings
              </div>
              <div className="text-xs sm:text-sm font-bold text-violet-300 tabular-nums">
                {formatIndianNumber(petitionsCount)}
              </div>
            </div>
          </div>

          <form onSubmit={handleRunQuery} className="flex items-center gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search CNR, writ/bail matter, bench, or ask Nyaya AI (IST)..."
              className="flex-1 rounded-xl bg-slate-950/90 border border-slate-700/80 focus:border-amber-400/70 px-3.5 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 px-4 py-2 text-xs font-semibold text-cyan-200 cursor-pointer"
            >
              Query Bench
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
}
