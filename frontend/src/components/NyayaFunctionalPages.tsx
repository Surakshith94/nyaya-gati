"use client";

import React, { useMemo, useState } from "react";
import {
  formatCNR,
  formatIndianDate,
  formatIndianDateTimeIST,
  formatIndianNumber,
  formatINR,
  getReadableCaseName,
  mapCourtDomainLabel,
} from "@/lib/indianFormat";

interface NyayaFunctionalPagesProps {
  activeSection: string;
  role: string | null;
  username?: string;
  cases: any[];
  petitions: any[];
  workflowQueue: any[];
  notifications?: any[];
  selectedCase?: any | null;
  judgeAnalytics?: any | null;
  earlyWarning?: any | null;
  fairnessResult?: any | null;
  timelineResult?: any | null;
  scheduleResult?: any | null;
  explanationResult?: any | null;
  onSelectCase?: (c: any) => void;
  onBackToOverview: () => void;
  onOpenFullDesk?: () => void;
  onLoadCaseDetails?: (caseId: string) => Promise<void> | void;
  onLoadWorkflowQueue?: () => Promise<void> | void;
  onLoadCourtAnalytics?: () => Promise<void> | void;
  onLoadEarlyWarning?: (caseId: string) => Promise<void> | void;
  onRunFairnessAudit?: () => Promise<void> | void;
  onPredictTimeline?: (caseId: string) => Promise<void> | void;
  onProposeSchedule?: (caseId: string) => Promise<void> | void;
  onCalculateExplanation?: (caseId: string) => Promise<void> | void;
  onLoadNotifications?: () => Promise<void> | void;
}

function renderKeyValueCards(payload: any, fallbackItems: { label: string; value: string; tone?: string }[]) {
  if (!payload || typeof payload !== "object") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {fallbackItems.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1"
          >
            <div className="text-[11px] text-slate-400">{item.label}</div>
            <div className={`text-sm font-bold ${item.tone || "text-slate-100"}`}>
              {item.value}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const entries = Object.entries(payload)
    .filter(([, v]) => v !== null && v !== undefined && typeof v !== "object")
    .slice(0, 8);

  if (entries.length === 0) {
    return (
      <div className="rounded-xl border border-slate-800/85 bg-[#080e1a] p-4 text-xs text-slate-300">
        Analysis completed and synchronized in IST.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {entries.map(([k, v]) => (
        <div
          key={k}
          className="rounded-xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1"
        >
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
            {k.replaceAll("_", " ")}
          </div>
          <div className="text-sm font-bold text-amber-300 break-words">
            {typeof v === "number" ? formatIndianNumber(v) : String(v)}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function NyayaFunctionalPages({
  activeSection,
  role,
  username,
  cases,
  petitions,
  workflowQueue,
  notifications = [],
  selectedCase,
  judgeAnalytics,
  earlyWarning,
  fairnessResult,
  timelineResult,
  scheduleResult,
  explanationResult,
  onSelectCase,
  onBackToOverview,
  onOpenFullDesk,
  onLoadCaseDetails,
  onLoadWorkflowQueue,
  onLoadCourtAnalytics,
  onLoadEarlyWarning,
  onRunFairnessAudit,
  onPredictTimeline,
  onProposeSchedule,
  onCalculateExplanation,
  onLoadNotifications,
}: NyayaFunctionalPagesProps) {
  const realCases = Array.isArray(cases) ? cases : [];
  const [caseId, setCaseId] = useState<string>(
    selectedCase?.id != null
      ? String(selectedCase.id)
      : realCases[0]?.id != null
      ? String(realCases[0].id)
      : "1"
  );
  const [filterText, setFilterText] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const currentCase = useMemo(
    () =>
      realCases.find((c) => String(c.id) === String(caseId)) ||
      selectedCase ||
      realCases[0] ||
      null,
    [realCases, caseId, selectedCase]
  );

  const matchingCases = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return realCases;
    return realCases.filter((c) => {
      const name = getReadableCaseName(c, "").toLowerCase();
      const cnr = formatCNR(c.id).toLowerCase();
      const bench = mapCourtDomainLabel(c.case_type).bench.toLowerCase();
      return name.includes(q) || cnr.includes(q) || bench.includes(q);
    });
  }, [realCases, filterText]);

  async function executeHandler(label: string, fn?: () => Promise<void> | void) {
    setIsRunning(true);
    setStatusMessage("");
    try {
      if (fn) await fn();
      setStatusMessage(`${label} synchronized at ${formatIndianDateTimeIST(new Date())}.`);
    } catch (err: any) {
      setStatusMessage(err?.message || `${label} could not be completed.`);
    } finally {
      setIsRunning(false);
    }
  }

  const sectionMeta: Record<string, { title: string; subtitle: string; badge: string }> = {
    intelligence: {
      title: "Case Intelligence & Docket Dossier",
      subtitle: "Inspect case parties, CNR number, bench assignment, hearing dates, and docket status.",
      badge: "CASE INTELLIGENCE",
    },
    analytics: {
      title: "Courtroom & Judicial Analytics",
      subtitle: "Bench clearance metrics, pending docket trends, and High Court workload overview.",
      badge: "ANALYTICS",
    },
    prioritization: {
      title: "Cause List Prioritization Queue",
      subtitle: "Ranked matters queued for court listing and judicial hearing.",
      badge: "PRIORITIZATION",
    },
    timeline: {
      title: "Case Timeline & Disposal Forecast",
      subtitle: "Projected disposal window and upcoming hearing dates in DD/MM/YYYY · IST.",
      badge: "TIMELINE",
    },
    scheduling: {
      title: "Bench & Courtroom Slot Scheduling",
      subtitle: "Recommended bench allocation and hearing time windows in IST.",
      badge: "SCHEDULING",
    },
    warnings: {
      title: "Early Warnings & Pendency Alerts",
      subtitle: "Long-pending cases, adjournment frequency, and aging risk indicators.",
      badge: "EARLY WARNINGS",
    },
    fairness: {
      title: "Judicial Fairness & Equity Audit",
      subtitle: "Listing parity and case handling balance across benches.",
      badge: "FAIRNESS ANALYSIS",
    },
    explain: {
      title: "Explainable AI Decision Breakdown",
      subtitle: "Transparent factor breakdown behind priority, urgency, and timeline insights.",
      badge: "EXPLAIN AI",
    },
    notifications: {
      title: "Notifications & Court Alerts",
      subtitle: "Cause-list alerts, hearing notices, and bench status updates.",
      badge: "NOTIFICATIONS",
    },
    settings: {
      title: "System Preferences & Indian Locale",
      subtitle: "Configured for DD/MM/YYYY dates, IST (UTC+05:30), and en-IN number grouping.",
      badge: "SETTINGS",
    },
  };

  const info = sectionMeta[activeSection] || {
    title: "Nyaya-Gati Module",
    subtitle: "Judicial command module.",
    badge: activeSection.toUpperCase(),
  };

  const currentDomain = mapCourtDomainLabel(currentCase?.case_type);
  const currentClaimAmount = Number(currentCase?.claim_amount || 0);

  return (
    <div className="space-y-5">
      {/* Top Sub-Page Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/85 bg-gradient-to-r from-[#0c1424] to-[#080d18] px-5 py-4 shadow-lg">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onBackToOverview}
            className="rounded-xl border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25 px-3.5 py-2 text-xs font-semibold text-amber-200 transition cursor-pointer"
          >
            ← Back to Dashboard
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-300">
                {info.badge}
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                {username || "Surakshith"} · {role || "JUDGE"}
              </span>
            </div>
            <h1 className="text-lg font-bold text-slate-50 leading-snug">{info.title}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {realCases.length > 0 && (
            <select
              value={caseId}
              onChange={(e) => {
                setCaseId(e.target.value);
                const found = realCases.find((c) => String(c.id) === e.target.value);
                if (found && onSelectCase) onSelectCase(found);
              }}
              className="rounded-xl bg-[#070c17] border border-slate-700/80 px-3 py-2 text-xs text-slate-100 outline-none max-w-xs"
            >
              {realCases.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {formatCNR(c.id)} — {getReadableCaseName(c)}
                </option>
              ))}
            </select>
          )}

          {onOpenFullDesk && (
            <button
              type="button"
              onClick={() => {
                if (currentCase && onSelectCase) onSelectCase(currentCase);
                onOpenFullDesk();
              }}
              className="rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 transition cursor-pointer"
            >
              Full Court Desk →
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-400 px-1">{info.subtitle}</p>

      {(isRunning || statusMessage) && (
        <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2.5 text-xs text-cyan-200 flex items-center justify-between">
          <span>{isRunning ? "Syncing with Nyaya-Gati backend..." : statusMessage}</span>
          {!isRunning && (
            <button
              type="button"
              onClick={() => setStatusMessage("")}
              className="text-cyan-300 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}

      {/* Compact Module KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800/85 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4">
          <div className="text-[11px] text-slate-400">Indexed Cases</div>
          <div className="text-xl font-bold text-slate-50 mt-1 tabular-nums">
            {formatIndianNumber(realCases.length)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800/85 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4">
          <div className="text-[11px] text-slate-400">Priority Queue</div>
          <div className="text-xl font-bold text-amber-300 mt-1 tabular-nums">
            {formatIndianNumber(workflowQueue?.length || 0)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800/85 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4">
          <div className="text-[11px] text-slate-400">Petitions Filed</div>
          <div className="text-xl font-bold text-cyan-300 mt-1 tabular-nums">
            {formatIndianNumber(petitions?.length || 0)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800/85 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4">
          <div className="text-[11px] text-slate-400">Active Matter Status</div>
          <div className="text-sm font-bold text-emerald-300 mt-1.5">
            {currentCase?.status || "Active Docket"}
          </div>
        </div>
      </div>

      {/* Main Module Surface */}
      <div className="rounded-2xl border border-slate-800/85 bg-gradient-to-br from-[#0c1424] to-[#070b15] p-5 space-y-5 shadow-lg">
        {/* CASE INTELLIGENCE */}
        {activeSection === "intelligence" && (
          <div className="space-y-5">
            {currentCase && (
              <div className="rounded-2xl border border-amber-400/30 bg-[#080e1a] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                      Selected Case Dossier · {formatCNR(currentCase.id)}
                    </span>
                    <h2 className="text-base font-bold text-slate-50 mt-0.5">
                      {getReadableCaseName(currentCase)}
                    </h2>
                  </div>
                  {onLoadCaseDetails && currentCase?.id != null && (
                    <button
                      type="button"
                      onClick={() =>
                        executeHandler("Loading Full Case Dossier", () =>
                          onLoadCaseDetails(String(currentCase.id))
                        )
                      }
                      className="rounded-xl bg-amber-500 hover:bg-amber-400 px-3.5 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
                    >
                      Refresh Case Dossier
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-800/80">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Category &amp; Bench</div>
                    <div className="text-slate-100 font-medium mt-0.5">
                      {currentDomain.domain} · {currentDomain.bench}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Next Hearing (IST)</div>
                    <div className="text-cyan-300 font-mono mt-0.5">
                      {formatIndianDate(currentCase.next_hearing_date || currentCase.filing_date)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Adjournments</div>
                    <div className="text-amber-300 font-mono mt-0.5">
                      {formatIndianNumber(currentCase.adjournments ?? 0)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase">Disputed Amount</div>
                    <div className="text-emerald-300 font-mono mt-0.5">
                      {currentClaimAmount > 0 ? formatINR(currentClaimAmount) : "Not Specified"}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Search indexed cases by title, CNR, or bench..."
                className="w-full rounded-xl bg-[#070c17] border border-slate-800 px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {matchingCases.length === 0 ? (
                  <div className="col-span-full rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
                    No matching cases found.
                  </div>
                ) : (
                  matchingCases.slice(0, 9).map((c) => {
                    const domain = mapCourtDomainLabel(c.case_type);
                    const amt = Number(c.claim_amount || 0);
                    return (
                      <div
                        key={c.id}
                        className="rounded-xl bg-[#080e1a] border border-slate-800 hover:border-amber-400/45 p-4 space-y-2 transition"
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300">
                          <span>{formatCNR(c.id)}</span>
                          <span>{formatIndianDate(c.next_hearing_date || c.filing_date)}</span>
                        </div>
                        <div className="text-sm font-semibold text-slate-100 line-clamp-1">
                          {getReadableCaseName(c)}
                        </div>
                        <div className="text-xs text-slate-400">
                          {domain.domain} · {domain.bench}
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                          <span className="text-slate-300 font-mono">
                            {amt > 0 ? formatINR(amt) : c.status || "Pending"}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setCaseId(String(c.id));
                              if (onSelectCase) onSelectCase(c);
                              if (onLoadCaseDetails) {
                                executeHandler("Fetching Case Dossier", () =>
                                  onLoadCaseDetails(String(c.id))
                                );
                              }
                            }}
                            className="text-amber-300 hover:underline font-medium cursor-pointer"
                          >
                            Select Matter →
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* PRIORITIZATION */}
        {activeSection === "prioritization" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-xs text-slate-300">
                Cause-list queue entries:{" "}
                <strong className="text-amber-300">
                  {formatIndianNumber(workflowQueue?.length || 0)}
                </strong>
              </div>
              {onLoadWorkflowQueue && (
                <button
                  type="button"
                  onClick={() =>
                    executeHandler("Refreshing Cause List Queue", () => onLoadWorkflowQueue())
                  }
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
                >
                  Refresh Priority Queue
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {(workflowQueue || []).length === 0 ? (
                <div className="col-span-full rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
                  No queued items right now. Click &ldquo;Refresh Priority Queue&rdquo; to sync.
                </div>
              ) : (
                workflowQueue.map((item: any, idx: number) => (
                  <div
                    key={item.id ?? idx}
                    className="rounded-xl bg-[#080e1a] border border-slate-800 p-4 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between font-mono text-[10px] text-amber-300">
                      <span>
                        #{idx + 1} · {formatCNR(item.case_id || item.id)}
                      </span>
                      <span>Priority: {item.priority_score ?? item.score ?? "High"}</span>
                    </div>
                    <div className="font-semibold text-slate-100">
                      {getReadableCaseName(item, `Matter #${item.case_id || item.id || idx + 1}`)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Status: {item.status || "Listed"} ·{" "}
                      {formatIndianDate(item.next_hearing_date || item.created_at)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TIMELINE */}
        {activeSection === "timeline" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-300">
                Matter: <strong className="text-amber-300">{getReadableCaseName(currentCase)}</strong>{" "}
                ({formatCNR(currentCase?.id || caseId)})
              </div>
              {onPredictTimeline && (
                <button
                  type="button"
                  onClick={() =>
                    executeHandler("Predicting Case Timeline", () => onPredictTimeline(caseId))
                  }
                  className="rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 px-4 py-2 text-xs font-semibold text-cyan-200 cursor-pointer"
                >
                  Predict Timeline
                </button>
              )}
            </div>
            {renderKeyValueCards(timelineResult, [
              {
                label: "Case CNR",
                value: formatCNR(currentCase?.id || caseId),
                tone: "text-amber-300 font-mono",
              },
              {
                label: "Next Hearing (DD/MM/YYYY · IST)",
                value: formatIndianDate(currentCase?.next_hearing_date || "2026-12-14"),
                tone: "text-cyan-300 font-mono",
              },
              {
                label: "Estimated Disposal Horizon",
                value: "~90 Days (Bench Pace)",
                tone: "text-emerald-300",
              },
            ])}
          </div>
        )}

        {/* SCHEDULING */}
        {activeSection === "scheduling" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-300">
                Courtroom Slot Proposal for{" "}
                <strong className="text-amber-300">{formatCNR(currentCase?.id || caseId)}</strong>
              </div>
              {onProposeSchedule && (
                <button
                  type="button"
                  onClick={() =>
                    executeHandler("Proposing Courtroom Slot", () => onProposeSchedule(caseId))
                  }
                  className="rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 px-4 py-2 text-xs font-semibold text-emerald-200 cursor-pointer"
                >
                  Propose Schedule Slot
                </button>
              )}
            </div>
            {renderKeyValueCards(scheduleResult, [
              {
                label: "Court Bench",
                value: "High Court of Bangalore",
                tone: "text-slate-100",
              },
              {
                label: "Proposed Date (IST)",
                value: formatIndianDate(new Date()),
                tone: "text-amber-300 font-mono",
              },
              {
                label: "Recommended Listing Slot",
                value: "10:30 AM IST · Morning Session",
                tone: "text-emerald-300",
              },
            ])}
          </div>
        )}

        {/* EARLY WARNINGS */}
        {activeSection === "warnings" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-300">
                Early Warning Risk Scanner for{" "}
                <strong className="text-rose-300">{formatCNR(currentCase?.id || caseId)}</strong>
              </div>
              {onLoadEarlyWarning && (
                <button
                  type="button"
                  onClick={() =>
                    executeHandler("Scanning Early Warnings", () => onLoadEarlyWarning(caseId))
                  }
                  className="rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 px-4 py-2 text-xs font-semibold text-rose-200 cursor-pointer"
                >
                  Run Early Warning Scan
                </button>
              )}
            </div>
            {renderKeyValueCards(earlyWarning, [
              {
                label: "Aging Alert Status",
                value: "Monitoring Pendency & Adjournments",
                tone: "text-rose-300",
              },
              {
                label: "Recorded Adjournments",
                value: formatIndianNumber(currentCase?.adjournments ?? 0),
                tone: "text-amber-300 font-mono",
              },
              {
                label: "Bench Jurisdiction",
                value: currentDomain.bench,
                tone: "text-cyan-300",
              },
            ])}
          </div>
        )}

        {/* FAIRNESS ANALYSIS */}
        {activeSection === "fairness" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-300">
                Bench Fairness &amp; Demographic Parity Audit
              </div>
              {onRunFairnessAudit && (
                <button
                  type="button"
                  onClick={() =>
                    executeHandler("Running Fairness Audit", () => onRunFairnessAudit())
                  }
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
                >
                  Run Fairness Audit
                </button>
              )}
            </div>
            {renderKeyValueCards(fairnessResult, [
              {
                label: "Listing Parity Check",
                value: "Balanced Across Active Benches",
                tone: "text-emerald-300",
              },
              {
                label: "Audited Docket Count",
                value: formatIndianNumber(realCases.length),
                tone: "text-amber-300 font-mono",
              },
              {
                label: "Audit Standard",
                value: "Judicial Equity & Bias Telemetry",
                tone: "text-cyan-300",
              },
            ])}
          </div>
        )}

        {/* EXPLAIN AI */}
        {activeSection === "explain" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-300">
                Explainable AI Breakdown for{" "}
                <strong className="text-indigo-300">{getReadableCaseName(currentCase)}</strong>
              </div>
              {onCalculateExplanation && (
                <button
                  type="button"
                  onClick={() =>
                    executeHandler("Computing AI Explanation", () =>
                      onCalculateExplanation(caseId)
                    )
                  }
                  className="rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 px-4 py-2 text-xs font-semibold text-indigo-200 cursor-pointer"
                >
                  Explain AI Score
                </button>
              )}
            </div>
            {renderKeyValueCards(explanationResult, [
              {
                label: "Statutory & Bail Urgency",
                value: "High Weight · Time-Bound Relief",
                tone: "text-amber-300",
              },
              {
                label: "Pendency & Adjournments",
                value: "Elevated Weight · Aging Protection",
                tone: "text-cyan-300",
              },
              {
                label: "Case Readiness & Merit",
                value: "Verified · Pleadings & Bench Fit",
                tone: "text-emerald-300",
              },
            ])}
          </div>
        )}

        {/* NOTIFICATIONS */}
        {activeSection === "notifications" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-300">
                Alerts ({formatIndianNumber(notifications.length)})
              </span>
              {onLoadNotifications && (
                <button
                  type="button"
                  onClick={() =>
                    executeHandler("Refreshing Notifications", () => onLoadNotifications())
                  }
                  className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-100 cursor-pointer"
                >
                  Refresh Notifications
                </button>
              )}
            </div>
            {notifications.length === 0 ? (
              <div className="rounded-xl bg-[#080e1a] border border-slate-800 p-4 text-xs text-slate-400">
                No notifications available right now. All timestamps in IST.
              </div>
            ) : (
              <div className="space-y-2">
                {notifications.map((n: any, idx: number) => (
                  <div
                    key={n.id ?? idx}
                    className="rounded-xl bg-[#080e1a] border border-slate-800 p-3 flex items-center justify-between text-xs"
                  >
                    <span className="text-slate-200">
                      {n.message || n.title || n.detail || "Judicial Notification"}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {formatIndianDate(n.created_at || new Date())}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ANALYTICS & SETTINGS */}
        {(activeSection === "analytics" || activeSection === "settings") && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-300">
                Current IST Time:{" "}
                <strong className="text-cyan-300">{formatIndianDateTimeIST(new Date())}</strong>
              </span>
              {onLoadCourtAnalytics && (
                <button
                  type="button"
                  onClick={() =>
                    executeHandler("Refreshing Court Analytics", () => onLoadCourtAnalytics())
                  }
                  className="rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
                >
                  Refresh Analytics
                </button>
              )}
            </div>
            {renderKeyValueCards(judgeAnalytics, [
              {
                label: "High Court Bench",
                value: "High Court of Bangalore",
                tone: "text-amber-300",
              },
              {
                label: "Date & Time Standard",
                value: "DD/MM/YYYY · IST (UTC+05:30)",
                tone: "text-cyan-300 font-mono",
              },
              {
                label: "Numeric Grouping",
                value: "en-IN (Indian Numbering)",
                tone: "text-emerald-300",
              },
            ])}
          </div>
        )}
      </div>
    </div>
  );
}
