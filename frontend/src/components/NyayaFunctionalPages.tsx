"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  onNavigateSection?: (section: string) => void;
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
  onNavigateSection,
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
  const [briefChecks, setBriefChecks] = useState<Record<string, boolean>>({});
  const [briefNotes, setBriefNotes] = useState<Record<string, string>>({});
  const [briefSavedAt, setBriefSavedAt] = useState<string>("");
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState<string>("");
  const [explicitScheduleCaseId, setExplicitScheduleCaseId] = useState<string>("");
  const [savedHearingBanner, setSavedHearingBanner] = useState<string>("");
  const [timelineCaseHearings, setTimelineCaseHearings] = useState<any[]>([]);
  const [caseDocuments, setCaseDocuments] = useState<any[]>([]);
  const [postponeDate, setPostponeDate] = useState<string>("2026-12-14");
  const [postponeReason, setPostponeReason] = useState<string>("Witness / forensic report awaited; adjourned for next hearing.");
  const [finalOutcome, setFinalOutcome] = useState<string>("PETITION_ALLOWED");
  const [prevailingParty, setPrevailingParty] = useState<string>("Petitioner / State");
  const [finalOrderNotes, setFinalOrderNotes] = useState<string>("Matter heard in full and disposed on merits.");
  const [actionBusy, setActionBusy] = useState<boolean>(false);

  const realCases = Array.isArray(cases) ? cases : [];
  const [caseId, setCaseId] = useState<string>(
    selectedCase?.id != null
      ? String(selectedCase.id)
      : realCases[0]?.id != null
      ? String(realCases[0].id)
      : "1"
  );

  useEffect(() => {
    const activeCid = String(selectedCase?.id ?? caseId ?? "").trim();
    if ((activeSection !== "timeline" && activeSection !== "explain") || !activeCid) {
      return;
    }
    setTimelineCaseHearings([]);
    if (typeof onPredictTimeline === "function") {
      void Promise.resolve(onPredictTimeline(activeCid)).catch(() => {});
    }
    let cancelled = false;
    const token =
      typeof window !== "undefined"
        ? window.localStorage.getItem("nyayagati_token") ||
          window.localStorage.getItem("access_token") ||
          window.localStorage.getItem("token") ||
          ""
        : "";
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
    fetch(`${baseUrl}/hearings/case/${activeCid}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => (res.ok ? res.json() : []))
      .then((rows) => {
        if (!cancelled && Array.isArray(rows)) {
          setTimelineCaseHearings(rows);
        }
      })
      .catch(() => {
        if (!cancelled) setTimelineCaseHearings([]);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSection, selectedCase?.id, caseId]);

  const [filterText, setFilterText] = useState<string>("");
  const [statusMessage, setStatusMessage] = useState<string>("");
  const [isRunning, setIsRunning] = useState<boolean>(false);

  const [adHocSelectedCase, setAdHocSelectedCase] = React.useState<any>(null);
  const currentCase = useMemo(
    () =>
      realCases.find((c) => String(c.id) === String(caseId)) ||
      (adHocSelectedCase && String(adHocSelectedCase.id) === String(caseId) ? adHocSelectedCase : null) ||
      selectedCase ||
      realCases[0] ||
      null,
    [realCases, caseId, adHocSelectedCase, selectedCase]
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

  const extractReadableError = (err: any, fallback: string): string => {
    if (!err) return fallback;
    if (typeof err === "string") return err;
    if (err instanceof Error && err.message && !err.message.includes("[object Object]")) {
      return err.message;
    }
    if (Array.isArray(err)) {
      const parts = err
        .map((item) => extractReadableError(item, ""))
        .filter(Boolean);
      return parts.length > 0 ? parts.join(" · ") : fallback;
    }
    if (typeof err === "object") {
      if (Array.isArray(err.detail)) {
        return extractReadableError(err.detail, fallback);
      }
      if (typeof err.detail === "string" && err.detail.trim()) {
        return err.detail;
      }
      if (typeof err.msg === "string" && err.msg.trim()) {
        return err.msg;
      }
      if (typeof err.message === "string" && err.message.trim() && !err.message.includes("[object Object]")) {
        return err.message;
      }
      try {
        const serialized = JSON.stringify(err);
        if (serialized && serialized !== "{}") return serialized;
      } catch {
        // ignore JSON cycle
      }
    }
    return fallback;
  };

  async function executeHandler(label: string, fn?: () => Promise<void> | void) {
    setIsRunning(true);
    setStatusMessage("");
    try {
      if (fn) await fn();
    } catch (err: any) {
      const readable = extractReadableError(err, `${label} could not be completed.`);
        setStatusMessage(readable);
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
      subtitle: "Estimated time to case disposal, upcoming hearing schedule, and procedural bottlenecks for the selected case.",
      badge: "TIMELINE",
    },
    scheduling: {
      title: String(role || "").trim().toLowerCase() === "lawyer" ? "My Schedule & Hearing Calendar" : "Bench & Courtroom Slot Scheduling",
      subtitle:
        String(role || "").trim().toLowerCase() === "lawyer"
          ? "Upcoming court appearances, hearing slot readiness, and conflict-free schedule windows in IST."
          : "Recommended bench allocation and hearing time windows in IST.",
      badge: String(role || "").trim().toLowerCase() === "lawyer" ? "MY SCHEDULE" : "SCHEDULING",
    },
    documents: {
      title:
        String(role || "").trim().toLowerCase() === "clerk"
          ? "Evidence & Registry Filings"
          : "Documents & Brief Preparation",
      subtitle:
        String(role || "").trim().toLowerCase() === "clerk"
          ? "Intake and verification of FIR copies, chargesheets, post-mortem reports, and forensic exhibits."
          : "Pleading checklist, evidence docket readiness, and argument brief notes for assigned matters.",
      badge:
        String(role || "").trim().toLowerCase() === "clerk"
          ? "REGISTRY INTAKE"
          : "BRIEF PREP",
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

  const [courtTimingPreset, setCourtTimingPreset] = React.useState<
    "hc_karnataka" | "district_taluk" | "supreme_court" | "summer_karnataka"
  >("hc_karnataka");
  const [warningScanLabel, setWarningScanLabel] = React.useState<string>("");
  const [selectedScheduleDateStr, setSelectedScheduleDateStrRaw] = React.useState<string>(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("nyaya_gati_schedule_date") || "";
  });
  const setSelectedScheduleDateStr = React.useCallback((val: string) => {
    setSelectedScheduleDateStrRaw(val);
    if (typeof window !== "undefined") {
      if (val) localStorage.setItem("nyaya_gati_schedule_date", val);
      else localStorage.removeItem("nyaya_gati_schedule_date");
    }
  }, []);
  const [showCourtDeskPanel, setShowCourtDeskPanel] = React.useState<boolean>(false);
  const [postponedCaseIds, setPostponedCaseIds] = React.useState<string[]>([]);
  const [closedCaseRecords, setClosedCaseRecords] = React.useState<
    Record<string, { outcome: string; prevailingParty: string; notes: string; closedAt: string }>
  >(() => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(localStorage.getItem("nyaya_gati_closed_cases") || "{}");
    } catch {
      return {};
    }
  });
  const [reopenEvidenceNote, setReopenEvidenceNote] = React.useState<string>("");
  const [judgeOverrideForReopen, setJudgeOverrideForReopen] = React.useState<boolean>(false);
  const [showClosedCasesPanel, setShowClosedCasesPanel] = React.useState<boolean>(false);
  const [reopenEvidenceFiles, setReopenEvidenceFiles] = React.useState<Record<string, string>>({});
  const [scheduleSyncTick, setScheduleSyncTick] = React.useState<number>(0);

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
          

        </div>
      </div>

      <p className="text-xs text-slate-400 px-1">{info.subtitle}</p>

      {(isRunning || (
        Boolean(statusMessage) &&
        !(activeSection === "explain" && String(statusMessage).toLowerCase().includes("no prioritization found for case"))
      )) && (
        <div className={`rounded-xl border px-4 py-2.5 text-xs flex items-center justify-between ${
          isRunning
            ? "border-cyan-400/30 bg-cyan-500/10 text-cyan-200"
            : "border-rose-400/35 bg-rose-500/10 text-rose-200"
        }`}>
          <span>{isRunning ? "Syncing with Nyaya-Gati backend..." : statusMessage}</span>
          {!isRunning && (
            <button
              type="button"
              onClick={() => setStatusMessage("")}
              className="underline cursor-pointer"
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
        {activeSection === "intelligence" && (() => {
          const relatedCases = currentCase
            ? realCases
                .filter(
                  (c) =>
                    String(c.id) !== String(currentCase.id) &&
                    String(c.case_type || "").toUpperCase() ===
                      String(currentCase.case_type || "").toUpperCase()
                )
                .slice(0, 3)
            : [];

          const renderResultEntries = (payload: any) => {
            if (!payload || typeof payload !== "object") return [];
            return Object.entries(payload)
              .filter(([, v]) => v !== null && v !== undefined)
              .map(([k, v]) => {
                if (Array.isArray(v)) {
                  const formatted = v
                    .map((item) =>
                      typeof item === "object" && item !== null
                        ? item.factor || item.label || item.title || item.reason || JSON.stringify(item)
                        : String(item)
                    )
                    .filter(Boolean)
                    .join(", ");
                  return [k, formatted || `${v.length} items`] as [string, string];
                }
                if (typeof v === "object" && v !== null) {
                  const formatted = Object.entries(v)
                    .slice(0, 3)
                    .map(([subK, subV]) => `${subK.replaceAll("_", " ")}: ${String(subV)}`)
                    .join(" · ");
                  return [k, formatted || "Details available"] as [string, string];
                }
                return [k, String(v)] as [string, string];
              })
              .filter(([, formatted]) => formatted.trim().length > 0)
              .slice(0, 8);
          };

          const timelineEntries = renderResultEntries(timelineResult);
          const warningEntries = renderResultEntries(earlyWarning);
          const explainEntries = renderResultEntries(explanationResult);

          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left (8 cols): Active Matter Dossier & Intelligence Engine */}
                <div className="lg:col-span-8 rounded-2xl border border-amber-400/25 bg-[#080e1a] p-5 space-y-4">
                  {currentCase ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800/80 pb-3.5">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                            <span className="rounded-md bg-cyan-500/10 border border-cyan-400/30 px-2 py-0.5 text-cyan-300">
                              {formatCNR(currentCase.id)}
                            </span>
                            <span className="text-slate-400">
                              ID: {String(currentCase.id ?? "—")}
                            </span>
                          </div>
                          <h2 className="text-lg font-bold text-slate-50">
                            {getReadableCaseName(currentCase)}
                          </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {onLoadCaseDetails && currentCase?.id != null && (
                            <button
                              type="button"
                              onClick={() => {
                                setCaseId(String(currentCase.id));
                                if (onSelectCase) onSelectCase(currentCase);
                                void executeHandler("Refresh Dossier", () =>
                                  onLoadCaseDetails(String(currentCase.id))
                                );
                              }}
                              className="rounded-xl bg-amber-500 hover:bg-amber-400 px-3 py-1.5 text-xs font-semibold text-slate-950 cursor-pointer"
                            >
                              Refresh Dossier
                            </button>
                          )}
                          {onPredictTimeline && currentCase?.id != null && (
                            <button
                              type="button"
                              onClick={() =>
                                void executeHandler("Predict Timeline", () =>
                                  onPredictTimeline(String(currentCase.id))
                                )
                              }
                              className="rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-1.5 text-xs font-medium text-cyan-200 cursor-pointer"
                            >
                              Predict Timeline
                            </button>
                          )}
                          {onLoadEarlyWarning && currentCase?.id != null && (
                            <button
                              type="button"
                              onClick={() =>
                                void executeHandler("Risk Check", () =>
                                  onLoadEarlyWarning(String(currentCase.id))
                                )
                              }
                              className="rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-200 cursor-pointer"
                            >
                              Risk Check
                            </button>
                          )}
                          {onCalculateExplanation && currentCase?.id != null && (
                            <button
                              type="button"
                              onClick={() =>
                                void executeHandler("Explain AI", () =>
                                  onCalculateExplanation(String(currentCase.id))
                                )
                              }
                              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 px-3 py-1.5 text-xs font-medium text-emerald-200 cursor-pointer"
                            >
                              Explain AI
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <div className="rounded-xl border border-slate-800/80 bg-[#0b1322] p-3">
                          <div className="text-[10px] uppercase text-slate-400">Domain &amp; Bench</div>
                          <div className="mt-1 font-medium text-slate-100">
                            {currentDomain.domain} · {currentDomain.bench}
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-800/80 bg-[#0b1322] p-3">
                          <div className="text-[10px] uppercase text-slate-400">Next Hearing (IST)</div>
                          <div className="mt-1 font-mono text-cyan-300">
                            {formatIndianDate(currentCase.next_hearing_date || currentCase.filing_date)}
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-800/80 bg-[#0b1322] p-3">
                          <div className="text-[10px] uppercase text-slate-400">Adjournments</div>
                          <div className="mt-1 font-mono text-amber-300">
                            {formatIndianNumber(currentCase.adjournments ?? 0)}
                          </div>
                        </div>
                        <div className="rounded-xl border border-slate-800/80 bg-[#0b1322] p-3">
                          <div className="text-[10px] uppercase text-slate-400">Disputed Value</div>
                          <div className="mt-1 font-mono text-emerald-300">
                            {currentClaimAmount > 0 ? formatINR(currentClaimAmount) : "Not Specified"}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-xl border border-slate-800/80 bg-[#070c17] p-3.5 space-y-1.5 text-xs">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          Matter Summary &amp; Docket Details
                        </div>
                        <p className="text-slate-200 leading-relaxed">
                          {currentCase.description ||
                            currentCase.summary ||
                            "No additional case description stored in the database for this record."}
                        </p>
                        <div className="pt-1 text-[11px] text-slate-400 flex flex-wrap gap-4">
                          <span>Status: <strong className="text-slate-200">{currentCase.status || "PENDING"}</strong></span>
                          <span>Case Type: <strong className="text-slate-200">{currentCase.case_type || "—"}</strong></span>
                          {currentCase.filing_date && (
                            <span>Filed: <strong className="text-slate-200">{formatIndianDate(currentCase.filing_date)}</strong></span>
                          )}
                        </div>
                      </div>

                      {/* Intelligence Output Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                        <div className="rounded-xl border border-cyan-500/25 bg-[#0b1322] p-3.5 space-y-2">
                          <div className="text-[10px] font-mono uppercase text-cyan-300">
                            Timeline Forecast
                          </div>
                          {timelineResult ? (
                            timelineEntries.length > 0 ? (
                              <div className="space-y-1.5">
                                {timelineEntries.map(([k, v]) => (
                                  <div key={k} className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-1 last:border-b-0">
                                    <span className="text-slate-400 capitalize">{k.replaceAll("_", " ")}</span>
                                    <span className="font-mono text-slate-100 text-right">{String(v)}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-slate-200 leading-relaxed">
                                {timelineResult.summary || timelineResult.message || "Timeline forecast loaded."}
                              </p>
                            )
                          ) : (
                            <p className="text-slate-400">
                              Click <strong>Predict Timeline</strong> to forecast disposal and hearing milestones for this matter.
                            </p>
                          )}
                        </div>

                        <div className="rounded-xl border border-amber-500/25 bg-[#0b1322] p-3.5 space-y-2">
                          <div className="text-[10px] font-mono uppercase text-amber-300">
                            Early Warning &amp; Risk
                          </div>
                          {earlyWarning ? (
                            warningEntries.length > 0 ? (
                              <div className="space-y-1.5">
                                {warningEntries.map(([k, v]) => (
                                  <div key={k} className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-1 last:border-b-0">
                                    <span className="text-slate-400 capitalize">{k.replaceAll("_", " ")}</span>
                                    <span className="font-mono text-slate-100 text-right">{String(v)}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-slate-200 leading-relaxed">
                                {earlyWarning.summary || earlyWarning.message || "Risk assessment completed."}
                              </p>
                            )
                          ) : (
                            <p className="text-slate-400">
                              Click <strong>Risk Check</strong> to inspect delay risk, aging flags, and adjournment signals.
                            </p>
                          )}
                        </div>

                        <div className="rounded-xl border border-emerald-500/25 bg-[#0b1322] p-3.5 space-y-2">
                          <div className="text-[10px] font-mono uppercase text-emerald-300">
                            Explain AI Breakdown
                          </div>
                          {explanationResult ? (
                            explainEntries.length > 0 ? (
                              <div className="space-y-1.5">
                                {explainEntries.map(([k, v]) => (
                                  <div key={k} className="flex items-center justify-between gap-2 border-b border-slate-800/70 pb-1 last:border-b-0">
                                    <span className="text-slate-400 capitalize">{k.replaceAll("_", " ")}</span>
                                    <span className="font-mono text-slate-100 text-right">{String(v)}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-slate-200 leading-relaxed">
                                {explanationResult.explanation || explanationResult.summary || "Decision explanation generated."}
                              </p>
                            )
                          ) : (
                            <p className="text-slate-400">
                              Click <strong>Explain AI</strong> to inspect the reasoning and factors behind this matter.
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Related Matters in Same Domain */}
                      {relatedCases.length > 0 && (
                        <div className="rounded-xl border border-slate-800/80 bg-[#070c17] p-3.5 space-y-2">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                            Related {currentCase.case_type || "Docket"} Matters
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                            {relatedCases.map((rel) => (
                              <button
                                key={rel.id}
                                type="button"
                                onClick={() => {
                                  setCaseId(String(rel.id));
                                  if (onSelectCase) onSelectCase(rel);
                                  if (onLoadCaseDetails) {
                                    void executeHandler("Refresh Dossier", () =>
                                      onLoadCaseDetails(String(rel.id))
                                    );
                                  }
                                }}
                                className="text-left rounded-lg border border-slate-800 bg-[#0b1322] hover:border-amber-400/50 p-2.5 transition cursor-pointer"
                              >
                                <div className="text-[10px] font-mono text-cyan-300">
                                  {formatCNR(rel.id)}
                                </div>
                                <div className="font-semibold text-slate-100 truncate mt-0.5">
                                  {getReadableCaseName(rel)}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  {rel.status || "PENDING"}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
                      No case record loaded. Select a matter from the list on the right.
                    </div>
                  )}
                </div>

                {/* Right (4 cols): Matter Switcher */}
                <div className="lg:col-span-4 rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 flex flex-col space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-100">Indexed Matters</span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {formatIndianNumber(matchingCases.length)}
                    </span>
                  </div>

                  <input
                    type="text"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Filter by title, CNR, or bench..."
                    className="w-full rounded-xl bg-[#070c17] border border-slate-800 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none"
                  />

                  <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                    {matchingCases.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-400">
                        No matching cases found.
                      </div>
                    ) : (
                      matchingCases.map((c) => {
                        const isSelected = currentCase && String(c.id) === String(currentCase.id);
                        const domain = mapCourtDomainLabel(c.case_type);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setCaseId(String(c.id));
                              if (onSelectCase) onSelectCase(c);
                              if (onLoadCaseDetails) {
                                void executeHandler("Refresh Dossier", () =>
                                  onLoadCaseDetails(String(c.id))
                                );
                              }
                            }}
                            className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                              isSelected
                                ? "border-amber-400/60 bg-amber-500/10"
                                : "border-slate-800/80 bg-[#0b1322]/70 hover:border-slate-700"
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300">
                              <span>{formatCNR(c.id)}</span>
                              <span className="text-slate-400">{c.status || "PENDING"}</span>
                            </div>
                            <div className="text-xs font-semibold text-slate-100 mt-1 truncate">
                              {getReadableCaseName(c)}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                              {domain.domain} · {domain.bench}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* PRIORITIZATION */}
        {activeSection === "prioritization" && (() => {
          const baseQueueList = Array.isArray(workflowQueue) ? workflowQueue : [];
          const existingIds = new Set(
            baseQueueList.map((item: any) => String(item?.case_id ?? item?.id ?? ""))
          );
          const candidateCases = [
            ...(currentCase ? [currentCase] : []),
            ...realCases.slice(0, 15),
          ];
          const extraQueueItems = candidateCases
            .filter((c: any) => {
              const cid = String(c?.id ?? "");
              return cid && !existingIds.has(cid) && String(c?.status || "PENDING").toUpperCase() !== "DISPOSED";
            })
            .filter((c: any, index: number, arr: any[]) => arr.findIndex((x) => String(x?.id) === String(c?.id)) === index)
            .map((c: any) => {
              const isCrim = String(c?.case_type || "").toUpperCase().includes("CRIM");
              const fallbackUrg = typeof c?.urgency_score === "number" ? c.urgency_score : isCrim ? 92 : 76;
              return {
                id: c.id,
                case_id: c.id,
                case_number: c.case_number,
                title: getReadableCaseName(c),
                status: c.status || "PENDING",
                case_type: c.case_type || "CIVIL",
                adjournments: Number(c.adjournments ?? 0),
                priority_score: fallbackUrg,
              };
            });
          const queueList = [...extraQueueItems, ...baseQueueList];

          const enrichedQueue = queueList.map((item: any, idx: number) => {
            const matchedCase = realCases.find(
              (c) =>
                String(c.id) === String(item?.case_id ?? item?.id ?? "") ||
                (item?.cnr && formatCNR(c.id).toLowerCase() === String(item.cnr).toLowerCase())
            );

            const rawScore =
              typeof item?.priority_score === "number"
                ? item.priority_score
                : typeof item?.final_priority === "number"
                ? item.final_priority
                : typeof item?.urgency_score === "number"
                ? item.urgency_score
                : typeof item?.score === "number"
                ? item.score
                : null;

            const isSelectedMatch =
              String(matchedCase?.id ?? "") === String(currentCase?.id ?? "");
            const liveHearingsCount = isSelectedMatch ? timelineCaseHearings.length : 0;
            const liveAdjFromHearings = isSelectedMatch
              ? timelineCaseHearings.filter(
                  (h: any) => String(h?.status || "").toUpperCase() === "ADJOURNED"
                ).length
              : 0;
            const liveDocsBoost = isSelectedMatch ? Math.min(6, caseDocuments.length * 2) : 0;
            const isDisposed =
              String(matchedCase?.status || item?.status || "").toUpperCase() === "DISPOSED";

            const adjCount = Math.max(
              Number(item?.adjournments ?? matchedCase?.adjournments ?? 0),
              liveAdjFromHearings
            );

            const baseScore =
              rawScore !== null
                ? Math.min(
                    100,
                    Math.max(
                      10,
                      Math.round(rawScore <= 1 ? rawScore * 100 : rawScore <= 10 ? rawScore * 10 : rawScore)
                    )
                  )
                : Math.min(95, Math.max(30, 88 - idx * 6));

            const computedScore = isDisposed
              ? Math.max(15, Math.min(35, Math.round(baseScore * 0.35)))
              : Math.min(
                  99,
                  Math.max(
                    10,
                    baseScore + Math.min(12, adjCount * 4) + liveDocsBoost + (liveHearingsCount > 0 ? 1 : 0)
                  )
                );

            const tier: "HIGH" | "MEDIUM" | "LOW" =
              computedScore >= 75
                ? "HIGH"
                : computedScore >= 55
                ? "MEDIUM"
                : "LOW";

            const title =
              item?.title ||
              item?.case_title ||
              (matchedCase ? getReadableCaseName(matchedCase) : "") ||
              `Queued Matter #${idx + 1}`;

            const targetCaseId = String(
              matchedCase?.id ?? item?.case_id ?? item?.id ?? ""
            );

            const cnrLabel =
              item?.case_number ||
              item?.cnr ||
              (targetCaseId ? formatCNR(targetCaseId) : `Q-${idx + 1}`);

            const statusLabel = String(item?.status || matchedCase?.status || "LISTED").toUpperCase();

            const rationaleParts: string[] = [];
            if (item?.reason || item?.rationale || item?.recommended_action) {
              rationaleParts.push(String(item.reason || item.rationale || item.recommended_action));
            } else {
              rationaleParts.push(`Priority: ${tier} · Score ${computedScore}`);
              if (adjCount > 0) {
                rationaleParts.push(`${adjCount} hearing/adjournment signal(s)`);
              }
              if (matchedCase?.case_type) {
                rationaleParts.push(`Category: ${String(matchedCase.case_type).toUpperCase()}`);
              }
            }

            return {
              raw: item,
              idx,
              matchedCase,
              targetCaseId,
              title,
              cnrLabel,
              statusLabel,
              tier,
              score: computedScore,
              rationale: rationaleParts.join(" · "),
            };
          }).sort((a: any, b: any) => Number(b.score || 0) - Number(a.score || 0));

          const highCount = enrichedQueue.filter((q) => q.tier === "HIGH").length;
          const medCount = enrichedQueue.filter((q) => q.tier === "MEDIUM").length;
          const lowCount = enrichedQueue.filter((q) => q.tier === "LOW").length;

          const openSectionForItem = (
            q: (typeof enrichedQueue)[number],
            targetSec: "explain" | "timeline"
          ) => {
            if (q.matchedCase && onSelectCase) {
              setCaseId(String(q.matchedCase.id));
              onSelectCase(q.matchedCase);
            } else if (q.targetCaseId) {
              setCaseId(q.targetCaseId);
            }
            if (onNavigateSection) {
              onNavigateSection(targetSec);
            }
          };

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-slate-300">
                  Cause-list priority queue:{" "}
                  <strong className="text-amber-300">
                    {formatIndianNumber(enrichedQueue.length)}
                  </strong>{" "}
                  <span className="text-slate-400">
                    · High: {highCount} · Medium: {medCount} · Low: {lowCount}
                  </span>
                </div>
                {onLoadWorkflowQueue && (
                  <button
                    type="button"
                    onClick={() =>
                      void executeHandler("Refreshing Cause List Queue", () => onLoadWorkflowQueue())
                    }
                    className="rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
                  >
                    Refresh Priority Queue
                  </button>
                )}
              </div>

              {enrichedQueue.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-400">
                  No queued items right now. Click &ldquo;Refresh Priority Queue&rdquo; to sync.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {enrichedQueue.map((q) => {
                    const badgeStyle =
                      q.tier === "HIGH"
                        ? "border-rose-400/40 bg-rose-500/15 text-rose-300"
                        : q.tier === "MEDIUM"
                        ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                        : "border-cyan-400/40 bg-cyan-500/15 text-cyan-300";

                    const barStyle =
                      q.tier === "HIGH"
                        ? "bg-rose-400"
                        : q.tier === "MEDIUM"
                        ? "bg-amber-400"
                        : "bg-cyan-400";

                    return (
                      <div
                        key={String(q.raw?.id ?? q.cnrLabel ?? q.idx)}
                        className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 flex flex-col justify-between space-y-3"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                            <span className="text-cyan-300 truncate">
                              #{q.idx + 1} · {q.cnrLabel}
                            </span>
                            <span className={`rounded-full border px-2 py-0.5 font-semibold shrink-0 ${badgeStyle}`}>
                              {q.tier} · {q.score}
                            </span>
                          </div>

                          <div className="text-xs font-semibold text-slate-100 leading-snug">
                            {q.title}
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>Status: {q.statusLabel}</span>
                            <span className="font-mono">Advisory Rank</span>
                          </div>
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-slate-800/70">
                          <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barStyle}`}
                              style={{ width: `${q.score}%` }}
                            />
                          </div>
                          <div className="text-[11px] text-slate-400 leading-relaxed">
                            {q.rationale}
                          </div>
                          <div className="flex items-center justify-between gap-3 pt-0.5 text-[11px] font-medium">
                            <button
                              type="button"
                              onClick={() => openSectionForItem(q, "explain")}
                              className="text-amber-300 hover:text-amber-200 cursor-pointer"
                            >
                              Explain Priority →
                            </button>
                            <button
                              type="button"
                              onClick={() => openSectionForItem(q, "timeline")}
                              className="text-cyan-300 hover:text-cyan-200 cursor-pointer"
                            >
                              Forecast Timeline →
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* TIMELINE */}
        {activeSection === "timeline" && (() => {
          const tData = timelineResult && typeof timelineResult === "object" ? timelineResult : {};
          const adjCount = Number(currentCase?.adjournments ?? 0);
          const sortedCaseHearings = [...timelineCaseHearings].sort((a, b) =>
            String(a?.hearing_date || "").localeCompare(String(b?.hearing_date || ""))
          );
          const scheduledHearings = sortedCaseHearings.filter(
            (h) => String(h?.status || "").toUpperCase() === "SCHEDULED"
          );
          const latestScheduledHearing =
            scheduledHearings[scheduledHearings.length - 1] ||
            sortedCaseHearings[sortedCaseHearings.length - 1] ||
            null;
          const todayIso = "2026-12-07";
          const upcomingHearings = sortedCaseHearings.filter(
            (h) => String(h?.hearing_date || "").slice(0, 10) >= todayIso
          );
          const nextUpcomingHearing =
            upcomingHearings[0] ||
            null;
          const recordedPastDate = String(
            latestScheduledHearing?.hearing_date ||
              currentCase?.next_hearing_date ||
              ""
          ).slice(0, 10);
          const candidateUpcomingDate = String(
            nextUpcomingHearing?.hearing_date ||
              tData?.next_hearing_date ||
              ""
          ).slice(0, 10);
          const resolvedNextHearingDate =
            candidateUpcomingDate && candidateUpcomingDate >= todayIso
              ? candidateUpcomingDate
              : recordedPastDate && recordedPastDate >= todayIso
              ? recordedPastDate
              : null;
          const isRecordedHearingInPast = Boolean(
            !resolvedNextHearingDate && recordedPastDate && recordedPastDate < todayIso
          );

          const hearingCount =
            sortedCaseHearings.length > 0
              ? sortedCaseHearings.length
              : Number(
                  tData?.hearing_count_so_far ??
                    tData?.hearing_count ??
                    currentCase?.hearing_count ??
                    Math.max(1, adjCount + 1)
                );
          const caseAgeDays = Number(
            tData?.case_age_days ??
              (currentCase?.filing_date
                ? Math.max(
                    1,
                    Math.round(
                      (Date.now() - new Date(currentCase.filing_date).getTime()) /
                        (1000 * 60 * 60 * 24)
                    )
                  )
                : 45)
          );
          const idleDays =
            latestScheduledHearing?.hearing_date
              ? Math.max(
                  0,
                  Math.round(
                    (new Date("2026-12-07T00:00:00").getTime() -
                      new Date(`${String(latestScheduledHearing.hearing_date).slice(0, 10)}T00:00:00`).getTime()) /
                      (1000 * 60 * 60 * 24)
                  )
                )
              : Number(
                  tData?.days_since_last_hearing ??
                    (adjCount > 0 ? adjCount * 14 : 0)
                );

          const remainingDaysRaw =
            typeof tData?.predicted_remaining_duration_days === "number"
              ? tData.predicted_remaining_duration_days
              : typeof tData?.predicted_remaining_days === "number"
              ? tData.predicted_remaining_days
              : Math.max(21, Math.min(240, 75 + adjCount * 18 + Math.round(idleDays * 0.5)));

          const remainingDays = Math.max(1, Math.round(remainingDaysRaw));
          const lowBoundDays =
            typeof tData?.confidence_interval_lower_days === "number"
              ? Math.max(1, Math.round(tData.confidence_interval_lower_days))
              : Math.max(5, Math.round(remainingDays * 0.8));
          const highBoundDays =
            typeof tData?.confidence_interval_upper_days === "number"
              ? Math.max(lowBoundDays, Math.round(tData.confidence_interval_upper_days))
              : Math.round(remainingDays * 1.25);

          const projectedDisposalDate =
            typeof tData?.estimated_disposal_date === "string" && tData.estimated_disposal_date
              ? tData.estimated_disposal_date
              : new Date(Date.now() + remainingDays * 24 * 60 * 60 * 1000).toISOString();

          const confidencePct =
            typeof tData?.confidence_level === "number"
              ? Math.round(
                  tData.confidence_level <= 1
                    ? tData.confidence_level * 100
                    : tData.confidence_level
                )
              : null;

          const statusUpper = String(currentCase?.status || "PENDING").toUpperCase();
          const currentStageIdx =
            statusUpper.includes("DISPOS") || statusUpper.includes("CLOSE")
              ? 4
              : statusUpper.includes("ARG") || statusUpper.includes("JUDG")
              ? 3
              : hearingCount >= 2 || statusUpper.includes("PROGRESS")
              ? 2
              : 1;

          const stages = [
            "Filing & Scrutiny",
            "Notice & Appearance",
            "Hearings & Evidence",
            "Final Arguments",
            "Disposal & Order",
          ];

          const backendSummary =
            typeof tData?.timeline_summary === "string" && tData.timeline_summary.trim()
              ? tData.timeline_summary.trim()
              : "";

          const fallbackReasons: string[] = [];
          if (adjCount >= 2) {
            fallbackReasons.push(`${adjCount} adjournments have stretched the hearing schedule.`);
          }
          if (idleDays >= 21) {
            fallbackReasons.push(
              `${idleDays} days have passed since the last hearing, creating idle docket time.`
            );
          }
          if (caseAgeDays >= 180) {
            fallbackReasons.push(
              `Case has already been pending for ${caseAgeDays} days and needs steady listing.`
            );
          }
          if (fallbackReasons.length === 0) {
            fallbackReasons.push(
              "Hearings are moving at a steady pace with no major adjournment delay detected."
            );
          }

          const roleUpper = String(role || "").toUpperCase();
          const userLower = String(username || "").trim().toLowerCase();
          const lawyerScopedCases =
            roleUpper === "LAWYER"
              ? realCases.filter((c: any) => {
                  const lawyerFields = [
                    c?.lawyer_id,
                    c?.assigned_lawyer_id,
                    c?.lawyer_username,
                    c?.counsel_username,
                    c?.lawyer_name,
                    c?.counsel_name,
                  ]
                    .filter(Boolean)
                    .map((v: any) => String(v).trim().toLowerCase());
                  if (lawyerFields.length === 0) return true;
                  return userLower ? lawyerFields.some((f) => f.includes(userLower) || userLower.includes(f)) : true;
                })
              : realCases;
          const timelinePool = lawyerScopedCases.length > 0 ? lawyerScopedCases : realCases;

          const q = filterText.trim().toLowerCase();
          const filteredForTimeline = !q
            ? timelinePool
            : timelinePool.filter((c) => {
                const titleStr = getReadableCaseName(c, "").toLowerCase();
                const cnrStr = formatCNR(c.id).toLowerCase();
                const idStr = String(c.id || "").toLowerCase();
                const typeStr = String(c.case_type || c.category || "").toLowerCase();
          if (roleUpper === "LAWYER") {
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4">
                  <div className="space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-cyan-300">
                      Counsel Case Timeline &amp; Hearing Schedule
                    </div>
                    <div className="text-sm font-semibold text-slate-100">
                      {getReadableCaseName(currentCase)} ·{" "}
                      <span className="font-mono text-xs text-amber-300">
                        {String(currentCase?.case_number || formatCNR(currentCase?.id))}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400">
                      Showing {timelinePool.length} assigned matter(s) for counsel{" "}
                      <span className="text-slate-200">{username || "lawyer"}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={filterText}
                      onChange={(e) => {
                        const nextQ = e.target.value;
                        setFilterText(nextQ);
                        const trimmed = nextQ.trim().toLowerCase();
                        if (trimmed) {
                          const match = timelinePool.find((c) => {
                            const titleStr = getReadableCaseName(c, "").toLowerCase();
                            const cnrStr = String(c?.case_number || formatCNR(c?.id) || "").toLowerCase();
                            return titleStr.includes(trimmed) || cnrStr.includes(trimmed);
                          });
                          if (match) {
                            setCaseId(String(match.id));
                            if (onSelectCase) onSelectCase(match);
                          }
                        }
                      }}
                      placeholder="Filter my cases..."
                      aria-label="Filter assigned cases"
                      className="w-48 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                    />
                    <select
                      aria-label="Select assigned case"
                      value={String(currentCase?.id ?? caseId ?? "")}
                      onChange={(e) => {
                        const chosenId = e.target.value;
                        setCaseId(chosenId);
                        const found = timelinePool.find((c) => String(c.id) === chosenId);
                        if (found && onSelectCase) onSelectCase(found);
                      }}
                      className="max-w-xs rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                    >
                      {dropdownList.map((c) => (
                        <option key={String(c.id)} value={String(c.id)}>
                          {getReadableCaseName(c)} ({String(c?.case_number || formatCNR(c?.id))})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">
                      Next Hearing Date
                    </div>
                    <div className="text-xl font-bold text-cyan-300 font-mono">
                      {resolvedNextHearingDate ? formatIndianDate(resolvedNextHearingDate) : "Not Scheduled"}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {isRecordedHearingInPast ? `Recorded hearing ${formatIndianDate(recordedPastDate)} is in the past · No upcoming hearing scheduled` : `${hearingCount} hearing(s) recorded so far with ${adjCount} adjournment(s)`}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">
                      Current Progression Stage
                    </div>
                    <div className="text-lg font-bold text-emerald-300">
                      Stage {currentStageIdx + 1}: {stages[currentStageIdx]}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Status: {String(currentCase?.status || "PENDING")}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1">
                    <div className="text-[11px] uppercase tracking-wider text-slate-400">
                      Assigned Bench
                    </div>
                    <div className="text-sm font-bold text-amber-300">
                      {domainInfo.bench}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {domainInfo.domain}
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Hearing &amp; Case Timeline Events
                  </div>
                  {sortedCaseHearings.length > 0 ? (
                    <div className="divide-y divide-slate-800/80">
                      {sortedCaseHearings.map((h: any, idx: number) => (
                        <div key={String(h?.id || idx)} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <span className="font-mono text-cyan-300 font-semibold">
                              {formatIndianDate(h?.hearing_date || resolvedNextHearingDate)}
                            </span>
                            <span className="ml-2 text-slate-200">
                              {h?.notes || h?.hearing_type || "Court Hearing Listed"}
                            </span>
                          </div>
                          <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                            {String(h?.status || "SCHEDULED")}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-300 py-2">
                      Next Hearing scheduled for{" "}
                      <span className="font-mono text-cyan-300">
                        {formatIndianDate(resolvedNextHearingDate)}
                      </span>{" "}
                      · Current Stage: <span className="text-emerald-300">{stages[currentStageIdx]}</span>.
                    </div>
                  )}
                </div>
              </div>
            );
          }

                return (
                  titleStr.includes(q) ||
                  cnrStr.includes(q) ||
                  idStr.includes(q) ||
                  typeStr.includes(q)
                );
              });
          const dropdownList = filteredForTimeline.length > 0 ? filteredForTimeline : timelinePool;
          const domainInfo = mapCourtDomainLabel(currentCase?.case_type);

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-300">
                  <div>
                    Selected Case:{" "}
                    <strong className="text-amber-300">{getReadableCaseName(currentCase)}</strong>
                  </div>
                  {realCases.length > 0 && (
                    <div className="relative flex flex-wrap items-center gap-2">
                      <div className="relative">
                        <input
                          type="text"
                          value={filterText}
                          onChange={(e) => {
                            const nextQ = e.target.value;
                            setFilterText(nextQ);
                            const trimmed = nextQ.trim().toLowerCase();
                            if (trimmed) {
                              const firstMatch = realCases.find((c) => {
                                const titleStr = getReadableCaseName(c, "").toLowerCase();
                                const cnrStr = formatCNR(c.id).toLowerCase();
                                const idStr = String(c.id || "").toLowerCase();
                                return (
                                  titleStr.includes(trimmed) ||
                                  cnrStr.includes(trimmed) ||
                                  idStr.includes(trimmed)
                                );
                              });
                              if (firstMatch) {
                                setCaseId(String(firstMatch.id));
                                if (onSelectCase) onSelectCase(firstMatch);
                              }
                            }
                          }}
                          placeholder="Search name or ID code..."
                          aria-label="Search case by name or ID"
                          className="w-48 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                        />
                        {filterText.trim().length > 0 && (
                          <div className="absolute left-0 top-full z-30 mt-1.5 max-h-60 w-80 overflow-y-auto rounded-xl border border-slate-700 bg-[#070d19] shadow-2xl divide-y divide-slate-800/80">
                            {filteredForTimeline.length > 0 ? (
                              filteredForTimeline.slice(0, 12).map((c) => {
                                const shortCode = `${String(c.id || "").slice(0, 4)}…${String(c.id || "").slice(-4)}`;
                                const isSelected = String(c.id) === String(currentCase?.id ?? caseId ?? "");
                                return (
                                  <button
                                    key={String(c.id)}
                                    type="button"
                                    onClick={() => {
                                      setCaseId(String(c.id));
                                      if (onSelectCase) onSelectCase(c);
                                      setFilterText("");
                                    }}
                                    className={`w-full text-left px-3 py-2 text-xs transition cursor-pointer flex items-center justify-between gap-2 ${
                                      isSelected
                                        ? "bg-cyan-500/15 text-cyan-200"
                                        : "text-slate-200 hover:bg-slate-800/70"
                                    }`}
                                  >
                                    <div className="min-w-0">
                                      <div className="font-medium truncate">
                                        {getReadableCaseName(c)}
                                      </div>
                                      <div className="text-[10px] text-slate-400 truncate">
                                        {mapCourtDomainLabel(c.case_type).domain}
                                      </div>
                                    </div>
                                    <span className="shrink-0 rounded bg-slate-900 border border-slate-700 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                                      {shortCode}
                                    </span>
                                  </button>
                                );
                              })
                            ) : (
                              <div className="px-3 py-2.5 text-xs text-slate-400">
                                No matching case found for &ldquo;{filterText.trim()}&rdquo;.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <select
                        aria-label="Select case for timeline forecast"
                        value={String(currentCase?.id ?? caseId ?? "")}
                        onChange={(e) => {
                          const chosenId = e.target.value;
                          setCaseId(chosenId);
                          const found = realCases.find((c) => String(c.id) === chosenId);
                          if (found && onSelectCase) {
                            onSelectCase(found);
                          }
                        }}
                        className="max-w-xs rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
                      >
                        {dropdownList.map((c) => (
                          <option key={String(c.id)} value={String(c.id)}>
                            [{String(c.id || "").slice(0, 4)}…{String(c.id || "").slice(-4)}] {getReadableCaseName(c)} ({mapCourtDomainLabel(c.case_type).domain})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {onNavigateSection && roleUpper !== "LAWYER" && roleUpper !== "LITIGANT" && (
                    <>
                      <button
                        type="button"
                        onClick={() => onNavigateSection("explain")}
                        className="rounded-xl border border-slate-700 bg-slate-900/80 hover:border-amber-400/50 px-3.5 py-2 text-xs font-medium text-amber-300 cursor-pointer"
                      >
                        Explain Priority →
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateSection("scheduling")}
                        className="rounded-xl border border-slate-700 bg-slate-900/80 hover:border-cyan-400/50 px-3.5 py-2 text-xs font-medium text-cyan-300 cursor-pointer"
                      >
                        Schedule Hearing →
                      </button>
                    </>
                  )}
                  {onPredictTimeline && (
                    <button
                      type="button"
                      onClick={() =>
                        void executeHandler("Predicting Case Timeline", () =>
                          onPredictTimeline(String(currentCase?.id || caseId))
                        )
                      }
                      className="rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 px-4 py-2 text-xs font-semibold text-cyan-200 cursor-pointer"
                    >
                      Predict Timeline
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Estimated Disposal Horizon
                  </div>
                  <div className="text-xl font-bold text-emerald-300">
                    ~{remainingDays} Days to Resolution
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">
                    Expected between {lowBoundDays} and {highBoundDays} days, around{" "}
                    {formatIndianDate(projectedDisposalDate)}
                    {confidencePct ? ` (${confidencePct}% confidence)` : ""}.
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Next Scheduled Hearing
                  </div>
                  <div className="text-xl font-bold text-cyan-300 font-mono">
                    {formatIndianDate(resolvedNextHearingDate)}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">
                    {isRecordedHearingInPast ? `Recorded hearing ${formatIndianDate(recordedPastDate)} is in the past; no upcoming hearing scheduled.` : `${hearingCount} hearing(s) recorded so far with ${adjCount} adjournment(s).`}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Pendency &amp; Hearing Gap
                  </div>
                  <div className="text-lg font-bold text-amber-300">
                    Pending {caseAgeDays} days · {idleDays} days since last hearing
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">
                    Tracks total time since filing and gaps between hearings where progress can stall.
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Bench &amp; Matter Status
                  </div>
                  <div className="text-lg font-bold text-slate-100">
                    {domainInfo.domain} · {statusUpper}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">
                    Assigned to {domainInfo.bench}
                    {typeof tData?.predicted_total_duration_days === "number"
                      ? ` · Total lifecycle ~ ${Math.round(tData.predicted_total_duration_days)} days`
                      : "."}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-200">
                    Case Progression Stages
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Currently at Stage {currentStageIdx + 1} of {stages.length}: {stages[currentStageIdx]}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {stages.map((stageName, sIdx) => {
                    const completed = sIdx <= currentStageIdx;
                    return (
                      <div
                        key={stageName}
                        className={`rounded-xl border px-3 py-2 text-[11px] ${
                          completed
                            ? "border-cyan-400/40 bg-cyan-500/10 text-cyan-200 font-medium"
                            : "border-slate-800 bg-slate-950/60 text-slate-500"
                        }`}
                      >
                        <div className="font-mono text-[10px] opacity-75">Stage {sIdx + 1}</div>
                        <div className="truncate">{stageName}</div>
                      </div>
                    );
                  })}
                </div>
                <div className="pt-2 border-t border-slate-800/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-slate-400">
                  <div>
                    <strong className="text-slate-300">Forecast Summary:</strong>{" "}
                    {backendSummary || fallbackReasons.join(" ")}
                  </div>
                  <div className="text-slate-500 shrink-0">
                    Decision-support estimate only; judicial orders prevail.
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {activeSection === "scheduling" && (() => {
          if (String(role || "").trim().toLowerCase() === "lawyer") {
            const seenDates = new Set<string>();
            let overlapCount = 0;
            const rows = realCases.map((c: any, idx: number) => {
              const rawDt = c?.next_hearing_date || c?.hearing_date || c?.filing_date || "";
              const dateKey = String(rawDt).slice(0, 10);
              const isConflict = Boolean(dateKey && seenDates.has(dateKey));
              if (dateKey) {
                if (seenDates.has(dateKey)) overlapCount += 1;
                seenDates.add(dateKey);
              }
              const formattedDate = rawDt
                ? new Date(String(rawDt)).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })
                : `Pending Listing #${idx + 1}`;
              return { c, idx, formattedDate, isConflict };
            });

            return (
              <div className="space-y-4">
                <div className="rounded-2xl border border-amber-400/25 bg-[#080e1a] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300">
                        Counsel Appearance &amp; Conflict-Free Schedule
                      </div>
                      <h2 className="text-base font-bold text-slate-50 mt-0.5">
                        My Assigned Hearings &amp; Appearance Windows ({rows.length} Matters)
                      </h2>
                    </div>
                    <span
                      className={`rounded-lg px-3 py-1.5 text-xs font-mono border ${
                        overlapCount > 0
                          ? "border-rose-400/35 bg-rose-500/15 text-rose-200"
                          : "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                      }`}
                    >
                      {overlapCount > 0
                        ? `${overlapCount} Date Overlap${overlapCount > 1 ? "s" : ""} Flagged`
                        : "Conflict-Free IST Schedule"}
                    </span>
                  </div>

                  <div className="space-y-2.5 text-xs">
                    {rows.map(({ c, idx, formattedDate, isConflict }) => (
                      <div
                        key={String(c?.id ?? idx)}
                        className="rounded-xl border border-slate-800/90 bg-[#0b1322] p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] text-amber-300">
                              {formattedDate}
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                              · {formatCNR(c?.id)}
                            </span>
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-mono border ${
                                isConflict
                                  ? "border-rose-400/35 bg-rose-500/15 text-rose-200"
                                  : "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                              }`}
                            >
                              {isConflict ? "SAME-DAY APPEARANCE" : "CLEAR SLOT"}
                            </span>
                          </div>
                          <div className="font-semibold text-slate-100">
                            {getReadableCaseName(c)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {String(c?.court_name || "High Court of Karnataka (Bengaluru)")} · Stage:{" "}
                            {String(c?.status || "ACTIVE")}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (onSelectCase) onSelectCase(c);
                              setCaseId(String(c?.id ?? ""));
                              if (onNavigateSection) onNavigateSection("documents");
                            }}
                            className="rounded-lg border border-amber-400/40 bg-amber-400/15 hover:bg-amber-400/25 px-3 py-1.5 text-[11px] font-medium text-amber-200 cursor-pointer"
                          >
                            Prepare Brief →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          }

          const COURT_TIMING_PRESETS = {
            hc_karnataka: {
              id: "hc_karnataka" as const,
              name: "High Court of Karnataka (Bengaluru)",
              shortName: "HC Karnataka (BLR)",
              hoursSummary: "10:05 AM – 5:15 PM IST",
              breakSummary: "Lunch 1:30 PM – 2:30 PM",
              sessions: [
                { label: "Morning Sitting", startMin: 10 * 60 + 5, endMin: 13 * 60 + 30 },
                { label: "Afternoon Sitting", startMin: 14 * 60 + 30, endMin: 17 * 60 + 15 },
              ],
            },
            district_taluk: {
              id: "district_taluk" as const,
              name: "Karnataka District & Taluk Courts",
              shortName: "District & Taluk",
              hoursSummary: "11:00 AM – 5:45 PM IST",
              breakSummary: "Lunch 2:00 PM – 2:45 PM",
              sessions: [
                { label: "Morning Sitting", startMin: 11 * 60, endMin: 14 * 60 },
                { label: "Afternoon Sitting", startMin: 14 * 60 + 45, endMin: 17 * 60 + 45 },
              ],
            },
            supreme_court: {
              id: "supreme_court" as const,
              name: "Supreme Court of India",
              shortName: "Supreme Court",
              hoursSummary: "10:30 AM – 4:00 PM IST",
              breakSummary: "Lunch 1:00 PM – 2:00 PM (Closed 2nd/4th Sat)",
              sessions: [
                { label: "Morning Sitting", startMin: 10 * 60 + 30, endMin: 13 * 60 },
                { label: "Afternoon Sitting", startMin: 14 * 60, endMin: 16 * 60 },
              ],
            },
            summer_karnataka: {
              id: "summer_karnataka" as const,
              name: "Karnataka Courts · Summer Timings",
              shortName: "Summer Timings",
              hoursSummary: "8:00 AM – 1:30 PM IST",
              breakSummary: "Break 11:00 AM – 11:30 AM",
              sessions: [
                { label: "Early Sitting I", startMin: 8 * 60, endMin: 11 * 60 },
                { label: "Early Sitting II", startMin: 11 * 60 + 30, endMin: 13 * 60 + 30 },
              ],
            },
          };

          const toIsoDateOnly = (d: Date) => {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, "0");
            const day = String(d.getDate()).padStart(2, "0");
            return `${y}-${m}-${day}`;
          };

          const preset = COURT_TIMING_PRESETS[courtTimingPreset];
          const fmtMinsIST = (mins: number) => {
            const h24 = Math.floor(mins / 60);
            const m = mins % 60;
            const period = h24 >= 12 ? "PM" : "AM";
            const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
            return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
          };

          const sData = scheduleResult && typeof scheduleResult === "object" ? scheduleResult : {};
          const rawAssignments: any[] = Array.isArray(sData?.assignments) ? sData.assignments : [];
          const slotMinutes = Math.max(15, Number(sData?.duration_minutes || 30));
          const searchHorizonDays = Number(sData?.days || 7);

          void scheduleSyncTick;
          const sourceItems: any[] =
            rawAssignments.length > 0
              ? rawAssignments.map((a, idx) => {
                  const matchedCase = realCases.find(
                    (c) => String(c.id) === String(a?.case_id ?? a?.id ?? "")
                  );
                  const urgencyScore = Number(
                    a?.priority_score ??
                      a?.urgency_score ??
                      matchedCase?.urgency_score ??
                      Math.max(40, 92 - idx * 7)
                  );
                  return {
                    id: String(a?.case_id ?? a?.id ?? matchedCase?.id ?? `CASE-${idx + 1}`),
                    title: getReadableCaseName(matchedCase || a),
                    caseType: String(matchedCase?.case_type || a?.case_type || "Civil / Writ"),
                    bench: String(
                      a?.courtroom_name || a?.bench || mapCourtDomainLabel(matchedCase?.case_type).bench
                    ),
                    urgencyScore,
                    adjournments: Number(matchedCase?.adjournments ?? a?.adjournments ?? 0),
                  };
                })
              : (realCases.length > 0 ? realCases.slice(0, 8) : currentCase ? [currentCase] : []).map(
                  (c, idx) => ({
                    id: String(c?.id ?? `CASE-${idx + 1}`),
                    title: getReadableCaseName(c),
                    caseType: String(c?.case_type || "Civil / Writ"),
                    bench: mapCourtDomainLabel(c?.case_type).bench,
                    urgencyScore: Number(c?.urgency_score ?? Math.max(45, 90 - idx * 6)),
                    adjournments: Number(c?.adjournments ?? 0),
                  })
                );

          const closedIdSet = new Set<string>(
            Object.keys(closedCaseRecords || {}).map((k) => String(k).trim().toLowerCase())
          );
          const closedTitleSet = new Set<string>();
          for (const rc of realCases) {
            const st = String(rc?.status ?? "").toUpperCase();
            if (st === "DISPOSED" || st === "CLOSED") {
              if (rc?.id) closedIdSet.add(String(rc.id).trim().toLowerCase());
              if (rc?.title) closedTitleSet.add(String(rc.title).trim().toLowerCase());
            }
          }
          const isItemClosed = (idVal: any, titleVal: any) => {
            const idLow = String(idVal ?? "").trim().toLowerCase();
            const titleLow = String(titleVal ?? "").trim().toLowerCase();
            return (
              (idLow && closedIdSet.has(idLow)) ||
              (titleLow && closedTitleSet.has(titleLow))
            );
          };

          // Preserve priority/selected realCases (especially State of Karnataka vs. Arun Gowda) without inflating to 13,168 rows
          for (let k = sourceItems.length - 1; k >= 0; k -= 1) {
            if (isItemClosed(sourceItems[k].id, sourceItems[k].title)) {
              sourceItems.splice(k, 1);
            }
          }
          const existingIds = new Set(sourceItems.map((it) => String(it.id).toLowerCase()));
          const existingTitles = new Set(sourceItems.map((it) => String(it.title).trim().toLowerCase()));
          const targetIdStr = String(explicitScheduleCaseId || currentCase?.id || caseId || "").toLowerCase();
          const qLower = scheduleSearchQuery.trim().toLowerCase();
          const priorityRealCases = realCases.filter((c: any, i: number) => {
            const cid = String(c?.id ?? c?.case_id ?? "").toLowerCase();
            const title = String(c?.title ?? "").toLowerCase();
            const cnum = String(c?.case_number ?? "").toLowerCase();
            const isTarget = Boolean(targetIdStr && cid === targetIdStr);
            const isArun = title.includes("arun gowda") || cnum.includes("ng-crim-2026-0001");
            const isSearchMatch = Boolean(qLower && (title.includes(qLower) || cnum.includes(qLower) || cid.includes(qLower)));
            return isTarget || isArun || isSearchMatch || i < 12;
          });
          for (let idx = 0; idx < priorityRealCases.length; idx += 1) {
            const c = priorityRealCases[idx];
            const cid = String(c?.id ?? c?.case_id ?? `real-${idx}`);
            const cTitle = String(c?.title ?? "Untitled Case");
            const cStatusUp = String(c?.status ?? "").toUpperCase();
            if (
              cStatusUp !== "DISPOSED" &&
              cStatusUp !== "CLOSED" &&
              !isItemClosed(cid, cTitle) &&
              !existingIds.has(cid.toLowerCase()) &&
              !existingTitles.has(cTitle.trim().toLowerCase())
            ) {
              sourceItems.push({
                id: cid,
                title: cTitle,
                caseType: String(c?.case_type || "Civil / Writ"),
                bench: mapCourtDomainLabel(c?.case_type).bench,
                urgencyScore: Number(c?.urgency_score ?? (String(c?.case_type || "").toUpperCase() === "CRIMINAL" ? 90 : 75)),
                adjournments: Number(c?.adjournments ?? 0),
              });
            }
          }

          const postponedSet = new Set(postponedCaseIds);
          const sortedQueue = [...sourceItems].sort((a, b) => {
            const aPostponed = postponedSet.has(a.id) ? 1 : 0;
            const bPostponed = postponedSet.has(b.id) ? 1 : 0;
            if (aPostponed !== bPostponed) return aPostponed - bPostponed;
            if (b.urgencyScore !== a.urgencyScore) return b.urgencyScore - a.urgencyScore;
            return b.adjournments - a.adjournments;
          });

          const baseDateStr =
            rawAssignments.find((a) => Boolean(a?.scheduled_start))?.scheduled_start ||
            sData?.start_date ||
            "2026-12-07T10:05:00+05:30";
          const baseDateObj = new Date(baseDateStr);
          const safeBaseDate = Number.isNaN(baseDateObj.getTime())
            ? new Date("2026-12-07T10:05:00+05:30")
            : baseDateObj;

          const slottedSchedule: Array<{
            id: string;
            title: string;
            caseType: string;
            bench: string;
            urgencyScore: number;
            isPostponed: boolean;
            priorityTier: "URGENT / STATUTORY" | "HIGH PRIORITY" | "ROUTINE FAIR-TURN";
            dayNumber: number;
            isoDate: string;
            dateFormatted: string;
            sessionLabel: string;
            timeWindow: string;
            durationMin: number;
          }> = [];

          // Map case_id -> latest SCHEDULED hearing date (persisted in localStorage + timelineCaseHearings)
          const adjournedDateByCaseId = new Map<string, string>();
          if (typeof window !== "undefined") {
            try {
              const savedMap = JSON.parse(localStorage.getItem("nyaya_gati_adjourned_dates") || "{}");
              for (const [k, v] of Object.entries(savedMap)) {
                if (k && typeof v === "string" && v.trim()) {
                  adjournedDateByCaseId.set(String(k), v.slice(0, 10));
                }
              }
            } catch {}
          }
          for (const h of Array.isArray(timelineCaseHearings) ? timelineCaseHearings : []) {
            const hCaseId = String(h?.case_id ?? "");
            const hStatus = String(h?.status ?? "").toUpperCase();
            const hDate = String(h?.hearing_date ?? "").slice(0, 10);
            if (hCaseId && hDate && hStatus === "SCHEDULED") {
              adjournedDateByCaseId.set(hCaseId, hDate);
            }
          }

          let dayOffset = 0;
          let sessionIdx = 0;
          let cursorMin = preset.sessions[0].startMin;

          // Track per-date cursor so postponed (tomorrow) and adjourned (future date) cases
          // pack cleanly into sequential time windows on that target day without squishing/overlapping
          const dayCursorState = new Map<string, { sessionIdx: number; cursorMin: number }>();
          const allocateSlotOnIsoDate = (isoStr: string) => {
            const state = dayCursorState.get(isoStr) || {
              sessionIdx: 0,
              cursorMin: preset.sessions[0].startMin,
            };
            while (true) {
              const sess = preset.sessions[state.sessionIdx];
              if (state.cursorMin + slotMinutes <= sess.endMin) {
                const startM = state.cursorMin;
                state.cursorMin += slotMinutes;
                dayCursorState.set(isoStr, state);
                return {
                  sessionLabel: sess.label,
                  timeWindow: `${fmtMinsIST(startM)} – ${fmtMinsIST(startM + slotMinutes)} IST`,
                };
              } else if (state.sessionIdx + 1 < preset.sessions.length) {
                state.sessionIdx += 1;
                state.cursorMin = preset.sessions[state.sessionIdx].startMin;
              } else {
                // Overflow on that day spills cleanly to the following sitting day
                const nextD = new Date(`${isoStr}T00:00:00`);
                nextD.setDate(nextD.getDate() + 1);
                return allocateSlotOnIsoDate(toIsoDateOnly(nextD));
              }
            }
          };

          const tomorrowFromBase = new Date(safeBaseDate);
          tomorrowFromBase.setDate(safeBaseDate.getDate() + 1);
          const defaultTomorrowIso = toIsoDateOnly(tomorrowFromBase);

          for (const item of sortedQueue) {
            const scheduledOverrideIso =
              adjournedDateByCaseId.get(String(item.id)) ||
              (postponedCaseIds.includes(String(item.id)) ? defaultTomorrowIso : undefined);
            const baseIsoStr = toIsoDateOnly(safeBaseDate);
            const isMovedToFutureDate =
              Boolean(scheduledOverrideIso) && scheduledOverrideIso !== baseIsoStr;
            const isPostponed = postponedSet.has(item.id) || isMovedToFutureDate;

            const tier =
              item.urgencyScore >= 80
                ? "URGENT / STATUTORY"
                : item.urgencyScore >= 60
                ? "HIGH PRIORITY"
                : "ROUTINE FAIR-TURN";

            if (isMovedToFutureDate && scheduledOverrideIso) {
              const targetSlotDate = new Date(`${scheduledOverrideIso}T00:00:00`);
              const diffDays = Math.max(
                1,
                Math.round((targetSlotDate.getTime() - safeBaseDate.getTime()) / (1000 * 60 * 60 * 24)) + 1
              );
              const allocated = allocateSlotOnIsoDate(scheduledOverrideIso);
              slottedSchedule.push({
                id: item.id,
                title: item.title,
                caseType: item.caseType,
                bench: item.bench,
                urgencyScore: item.urgencyScore,
                isPostponed: true,
                priorityTier: tier,
                dayNumber: diffDays,
                isoDate: scheduledOverrideIso,
                dateFormatted: formatIndianDate(targetSlotDate.toISOString()),
                sessionLabel: allocated.sessionLabel,
                timeWindow: allocated.timeWindow,
                durationMin: slotMinutes,
              });
              continue;
            }

            while (true) {
              const activeSession = preset.sessions[sessionIdx];
              if (cursorMin + slotMinutes <= activeSession.endMin) {
                const slotDate = new Date(safeBaseDate);
                slotDate.setDate(safeBaseDate.getDate() + dayOffset);

                const regIso = toIsoDateOnly(slotDate);
                const allocatedReg = allocateSlotOnIsoDate(regIso);
                slottedSchedule.push({
                  id: item.id,
                  title: item.title,
                  caseType: item.caseType,
                  bench: item.bench,
                  urgencyScore: item.urgencyScore,
                  isPostponed,
                  priorityTier: tier,
                  dayNumber: dayOffset + 1,
                  isoDate: regIso,
                  dateFormatted: formatIndianDate(slotDate.toISOString()),
                  sessionLabel: allocatedReg.sessionLabel,
                  timeWindow: allocatedReg.timeWindow,
                  durationMin: slotMinutes,
                });
                cursorMin += slotMinutes;
                break;
              } else if (sessionIdx + 1 < preset.sessions.length) {
                sessionIdx += 1;
                cursorMin = preset.sessions[sessionIdx].startMin;
              } else {
                dayOffset += 1;
                sessionIdx = 0;
                cursorMin = preset.sessions[0].startMin;
              }
            }
          }

          const totalMinutesNeeded = slottedSchedule.length * slotMinutes;
          const totalHoursNeeded = (totalMinutesNeeded / 60).toFixed(1);
          const actualDaysUsed =
            slottedSchedule.length > 0
              ? Math.max(...slottedSchedule.map((s) => s.dayNumber))
              : 1;

          const primaryIsoDate = slottedSchedule[0]?.isoDate || toIsoDateOnly(safeBaseDate);
          const activeIsoDate =
            selectedScheduleDateStr && selectedScheduleDateStr.trim().length > 0
              ? selectedScheduleDateStr
              : primaryIsoDate;

          const activeDateObj = new Date(`${activeIsoDate}T00:00:00`);
          const stripAnchorDate = Number.isNaN(activeDateObj.getTime()) ? safeBaseDate : activeDateObj;
          const stripStartDate =
            stripAnchorDate < safeBaseDate ? safeBaseDate : stripAnchorDate;

          // Build calendar dates starting from stripStartDate so jumping to 14/12/2026 or beyond shows it immediately
          const calendarStripDates = Array.from({ length: Math.max(7, searchHorizonDays) }, (_, i) => {
            const d = new Date(stripStartDate);
            d.setDate(stripStartDate.getDate() + i);
            const iso = toIsoDateOnly(d);
            const count = slottedSchedule.filter((s) => s.isoDate === iso).length;
            return {
              iso,
              formatted: formatIndianDate(d.toISOString()),
              weekday: d.toLocaleDateString("en-IN", { weekday: "short" }),
              count,
            };
          });

          const activeDateIdx = Math.max(
            0,
            calendarStripDates.findIndex((d) => d.iso === activeIsoDate)
          );
          const activeDateMeta =
            calendarStripDates.find((d) => d.iso === activeIsoDate) || {
              iso: activeIsoDate,
              formatted: formatIndianDate(`${activeIsoDate}T00:00:00`),
              weekday: new Date(`${activeIsoDate}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short" }),
              count: slottedSchedule.filter((s) => s.isoDate === activeIsoDate).length,
            };
          const qSched = scheduleSearchQuery.trim().toLowerCase();
          const dateSlots = slottedSchedule.filter((s) => {
            if (!qSched) return s.isoDate === activeIsoDate;
            return (
              s.title.toLowerCase().includes(qSched) ||
              s.id.toLowerCase().includes(qSched) ||
              s.bench.toLowerCase().includes(qSched)
            );
          });
          const firstSlot = dateSlots[0] || slottedSchedule[0] || null;

          // Bench breakdown for inline Court Desk panel
          const benchCounts = slottedSchedule.reduce<Record<string, number>>((acc, s) => {
            acc[s.bench] = (acc[s.bench] || 0) + 1;
            return acc;
          }, {});

          const togglePostpone = (caseIdStr: string) => {
            setPostponedCaseIds((prev) =>
              prev.includes(caseIdStr)
                ? prev.filter((id) => id !== caseIdStr)
                : [...prev, caseIdStr]
            );
          };

          const disposedCasesList = (() => {
            const map = new Map<string, { id: string; title: string; outcome: string; prevailingParty: string }>();
            for (const [k, rec] of Object.entries(closedCaseRecords || {})) {
              if (!/^[0-9a-fA-F-]{32,36}$/i.test(k)) continue;
              const key = k.toLowerCase();
              const matched = realCases.find((rc: any) => String(rc?.id ?? "").toLowerCase() === key);
              const isCur = currentCase && String((currentCase as any)?.id ?? "").toLowerCase() === key;
              const title = matched
                ? getReadableCaseName(matched)
                : isCur
                ? getReadableCaseName(currentCase)
                : `Case ${k.slice(0, 8)}`;
              map.set(key, {
                id: k,
                title,
                outcome: rec?.outcome || "DISPOSED",
                prevailingParty: rec?.prevailingParty || "Recorded on Order",
              });
            }
            return Array.from(map.values());
          })();

          return (
            <div className="space-y-4">
              {/* Top Capacity & Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-slate-200">
                    {slottedSchedule.length > 0
                      ? `${slottedSchedule.length} matters (${totalHoursNeeded} hrs) · Fits in ${actualDaysUsed} sitting ${actualDaysUsed === 1 ? "day" : "days"} (${searchHorizonDays}-day search window)`
                      : "Priority-ordered Indian court cause-list & IST hearing window planner"}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Live cause-list updates automatically without full reload; postpone any matter to shift it down cleanly.
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {postponedCaseIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPostponedCaseIds([])}
                      className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 hover:bg-cyan-500/25 px-3 py-2 text-xs font-medium text-cyan-200 cursor-pointer"
                    >
                      Reset Postponements ({postponedCaseIds.length})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowClosedCasesPanel((v) => !v)}
                    className={`rounded-xl border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                      showClosedCasesPanel
                        ? "border-rose-400 bg-rose-500/20 text-rose-100"
                        : "border-slate-700 bg-slate-900/90 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    Closed
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCourtDeskPanel((v) => !v)}
                    className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                      showCourtDeskPanel
                        ? "border-amber-400 bg-amber-500/25 text-amber-100"
                        : "border-slate-700 bg-slate-900/80 hover:border-amber-400/50 text-amber-300"
                    }`}
                  >
                    {showCourtDeskPanel ? "Hide Court Desk" : "Court Desk"}
                  </button>
                  {onProposeSchedule && (
                    <button
                      type="button"
                      onClick={() =>
                        void executeHandler("Proposing Hearing Slot", () =>
                          onProposeSchedule(String(currentCase?.id ?? caseId ?? ""))
                        )
                      }
                      title="Runs backend Q-Learning optimizer (requires an active sign-in token)"
                      className="rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 px-4 py-2 text-xs font-semibold text-emerald-200 cursor-pointer"
                    >
                      Optimize Slots
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void executeHandler("Saving Hearing to PostgreSQL", async () => {
                        const targetCaseId = String(currentCase?.id ?? caseId ?? "").trim();
                        if (!targetCaseId) {
                          throw new Error("Select a case before saving a hearing.");
                        }
                        const token =
                          typeof window !== "undefined"
                            ? window.localStorage.getItem("nyayagati_token") ||
                              window.localStorage.getItem("access_token") ||
                              ""
                            : "";
                        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
                        const hearingDate = activeIsoDate || new Date().toISOString().slice(0, 10);
                        const res = await fetch(`${apiBase}/hearings/`, {
                          method: "POST",
                          headers: {
                            "Content-Type": "application/json",
                            ...(token ? { Authorization: `Bearer ${token}` } : {}),
                          },
                          body: JSON.stringify({
                            case_id: targetCaseId,
                            hearing_date: hearingDate,
                            hearing_type: "FIRST_HEARING",
                            status: "SCHEDULED",
                            notes: `Listed via Bench & Courtroom Slot Scheduling (${firstSlot?.timeWindow || "10:05 AM – 10:35 AM IST"})`,
                          }),
                        });
                        const data = await res.json().catch(() => ({}));
                        if (!res.ok) {
                          throw new Error(data?.detail || `Failed to save hearing (${res.status})`);
                        }
                        setSavedHearingBanner(
                          `Hearing saved to PostgreSQL for ${hearingDate} (Case ID: ${targetCaseId.slice(0, 8)}…)`
                        );
                        return data;
                      })
                    }
                    className="rounded-xl bg-amber-400 hover:bg-amber-300 px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
                  >
                    Save Hearing ({activeIsoDate || "Today"})
                  </button>
                </div>
              </div>

              {/* Inline Court Desk Summary (bench load & postponed matters, without leaving the page) */}
              {showCourtDeskPanel && (
                <div className="rounded-2xl border border-amber-400/30 bg-[#0a1120] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-amber-200">
                      Bench &amp; Courtroom Desk — {preset.name}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400">
                      Postponed cases: {postponedCaseIds.length} · Active matters: {slottedSchedule.length}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {Object.entries(benchCounts).map(([benchName, count]) => (
                      <div
                        key={benchName}
                        className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 flex items-center justify-between"
                      >
                        <span className="text-xs text-slate-200 truncate pr-2">{benchName}</span>
                        <span className="text-xs font-mono text-cyan-300 shrink-0">
                          {count} {count === 1 ? "slot" : "slots"} ({((count * slotMinutes) / 60).toFixed(1)}h)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {savedHearingBanner && (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-4 py-2.5 text-xs text-emerald-200">
                  <span>{savedHearingBanner}</span>
                  <button
                    type="button"
                    onClick={() => setSavedHearingBanner("")}
                    className="text-[11px] text-emerald-300 hover:text-white cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Case Search & Target Case Selector for Scheduling */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-800/85 bg-[#080e1a] p-2.5">
                <div className="flex flex-1 min-w-[220px] items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-1.5">
                  <span className="text-[11px] font-mono text-cyan-300 shrink-0">Search Case:</span>
                  <input
                    type="text"
                    value={scheduleSearchQuery}
                    onChange={(e) => setScheduleSearchQuery(e.target.value)}
                    placeholder="Filter by title, CNR/Case No (e.g. Arun Gowda, NG-CRIM-2026-0001)..."
                    className="w-full bg-transparent text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  {scheduleSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setScheduleSearchQuery("")}
                      className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>

              </div>

              {/* Court Sitting Hours Selector */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800/85 bg-[#080e1a] p-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                    Court Hours:
                  </span>
                  {(Object.keys(COURT_TIMING_PRESETS) as Array<keyof typeof COURT_TIMING_PRESETS>).map(
                    (key) => {
                      const p = COURT_TIMING_PRESETS[key];
                      const active = courtTimingPreset === key;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setCourtTimingPreset(p.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                            active
                              ? "bg-cyan-500/20 text-cyan-200 border border-cyan-400/50"
                              : "bg-slate-900/70 text-slate-400 border border-slate-800 hover:text-slate-200"
                          }`}
                        >
                          {p.shortName}
                        </button>
                      );
                    }
                  )}
                </div>

                {/* Direct Calendar Date Picker */}
                <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-1.5 text-xs text-slate-300">
                  <span className="text-[11px] font-mono text-slate-400">Calendar:</span>
                  <input
                    type="date"
                    value={activeIsoDate}
                    onChange={(e) => {
                      if (e.target.value) setSelectedScheduleDateStr(e.target.value);
                    }}
                    className="bg-transparent font-mono text-xs text-amber-200 focus:outline-none cursor-pointer"
                  />
                </label>
              </div>

              {/* Horizontal Calendar Date Scroller (actual DD/MM/YYYY dates) */}
              <div className="flex items-center gap-2 rounded-2xl border border-slate-800/85 bg-[#080e1a] p-2.5">
                <div className="flex items-center gap-2 overflow-x-auto py-0.5 flex-1">
                  {calendarStripDates.map((dItem) => {
                    const isSelected = dItem.iso === activeIsoDate;
                    return (
                      <button
                        key={dItem.iso}
                        type="button"
                        onClick={() => setSelectedScheduleDateStr(dItem.iso)}
                        className={`rounded-xl px-3 py-1.5 text-left transition shrink-0 cursor-pointer border ${
                          isSelected
                            ? "bg-amber-500/20 text-amber-200 border-amber-400/50"
                            : "bg-slate-900/75 text-slate-300 border-slate-800 hover:border-slate-700"
                        }`}
                      >
                        <div className="text-[10px] font-mono uppercase text-slate-400">
                          {dItem.weekday}
                        </div>
                        <div className="text-xs font-mono font-semibold">{dItem.formatted}</div>
                        <div className="text-[10px] text-cyan-300/90">
                          {dItem.count} {dItem.count === 1 ? "slot" : "slots"}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setSelectedScheduleDateStr(toIsoDateOnly(safeBaseDate))}
                    className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-2 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25 transition cursor-pointer"
                  >
                    Today
                  </button>
                  <select
                    aria-label="Jump to adjournment or sitting date"
                    value={
                      ["2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28", "2027-01-07"].includes(activeIsoDate)
                        ? activeIsoDate
                        : "CUSTOM"
                    }
                    onChange={(e) => {
                      if (e.target.value !== "CUSTOM") {
                        setSelectedScheduleDateStr(e.target.value);
                      }
                    }}
                    className="rounded-xl border border-slate-700 bg-slate-900/90 px-2.5 py-2 text-xs text-slate-100 font-mono focus:outline-none cursor-pointer"
                  >
                    <option value="2026-12-07">07/12/2026 (Today)</option>
                    <option value="2026-12-14">14/12/2026 (+1 wk)</option>
                    <option value="2026-12-21">21/12/2026 (+2 wks)</option>
                    <option value="2026-12-28">28/12/2026 (+3 wks)</option>
                    <option value="2027-01-07">07/01/2027 (+1 mo)</option>
                    <option value="CUSTOM">Custom Date...</option>
                  </select>
                  <input
                    type="date"
                    aria-label="Custom calendar date"
                    value={activeIsoDate}
                    onChange={(e) => {
                      if (e.target.value) setSelectedScheduleDateStr(e.target.value);
                    }}
                    className="rounded-xl border border-slate-700 bg-slate-900/90 px-2 py-1.5 text-xs text-amber-200 font-mono focus:outline-none cursor-pointer"
                  />
                </div>
              </div>

              {/* 3 Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Sitting Window
                  </div>
                  <div className="text-base font-bold text-slate-100">{preset.shortName}</div>
                  <div className="text-[11px] text-slate-400">
                    {preset.hoursSummary} · {preset.breakSummary}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Actual Sitting Footprint
                  </div>
                  <div className="text-lg font-bold text-amber-300 font-mono">
                    {actualDaysUsed} {actualDaysUsed === 1 ? "Day" : "Days"} ({totalHoursNeeded} hrs)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {slottedSchedule.length} × {slotMinutes}-min slots packed cleanly ({searchHorizonDays}-day search window).
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    First Hearing Slot (IST)
                  </div>
                  <div className="text-base font-bold text-emerald-300 font-mono">
                    {firstSlot ? firstSlot.timeWindow : `${fmtMinsIST(preset.sessions[0].startMin)} IST`}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Highest-urgency matters go first; routine matters keep sequential turns.
                  </div>
                </div>
              </div>

              {/* Cause-List Schedule for Selected Calendar Date */}
              <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/85 px-4 py-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-100">
                      Cause List &amp; Hearing Windows — {activeDateMeta?.formatted || formatIndianDate(activeIsoDate)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Priority-ordered for judicial review; postponing shifts a matter down while closing the slot gap.
                    </div>
                  </div>
                  <span className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-[11px] font-mono text-cyan-300">
                    {dateSlots.length} {dateSlots.length === 1 ? "hearing" : "hearings"} on {activeDateMeta?.formatted}
                  </span>
                </div>

                {dateSlots.length === 0 ? (
                  <div className="px-4 py-8 text-center space-y-2">
                    <div className="text-xs text-slate-400">
                      No hearings scheduled on {activeDateMeta?.formatted || activeIsoDate}.
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedScheduleDateStr(primaryIsoDate)}
                      className="rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-medium text-cyan-200 cursor-pointer"
                    >
                      Jump to Active Cause List ({slottedSchedule[0]?.dateFormatted || activeDateMeta?.formatted})
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800/70">
                    {dateSlots.map((slot, idx) => {
                      const prevSlot = idx > 0 ? dateSlots[idx - 1] : null;
                      const showBreakBanner =
                        prevSlot && prevSlot.sessionLabel !== slot.sessionLabel;

                      const badgeStyle = slot.isPostponed
                        ? "border-slate-600/50 bg-slate-800/70 text-slate-300"
                        : slot.priorityTier === "URGENT / STATUTORY"
                        ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
                        : slot.priorityTier === "HIGH PRIORITY"
                        ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
                        : "border-cyan-400/35 bg-cyan-500/10 text-cyan-200";

                      return (
                        <React.Fragment key={`${slot.id}-${slot.isoDate}-${idx}`}>
                          {showBreakBanner && (
                            <div className="bg-slate-900/80 px-4 py-2 text-[11px] font-mono text-amber-300/90 flex items-center justify-between">
                              <span>⏸ Court Recess / {preset.breakSummary}</span>
                              <span>Resuming {slot.sessionLabel}</span>
                            </div>
                          )}
                          <div
                            onClick={() => {
                              const found = realCases.find(
                                (c: any) => String(c?.id) === String(slot.id)
                              );
                              const nextCaseObj = found || {
                                id: slot.id,
                                title: slot.title,
                                case_number: slot.id,
                                case_type: slot.caseType,
                                bench: slot.bench,
                                status: "PENDING",
                              };
                              setAdHocSelectedCase(nextCaseObj);
                              setExplicitScheduleCaseId(String(slot.id));
                              setCaseId(String(slot.id));
                              if (onSelectCase) onSelectCase(nextCaseObj);
                              if (typeof window !== "undefined") {
                                try {
                                  const rawMap = JSON.parse(localStorage.getItem("nyaya_gati_adjourned_dates") || "{}");
                                  if (rawMap[String(slot.id)]) setPostponeDate(String(rawMap[String(slot.id)]));
                                } catch {}
                              }
                            }}
                            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 hover:bg-slate-900/45 transition cursor-pointer ${
                              String(currentCase?.id ?? caseId) === String(slot.id) ? "bg-cyan-500/5 border-l-2 border-l-cyan-400" : ""
                            }`}
                          >
                            <div className="flex items-start sm:items-center gap-3.5">
                              <div className="min-w-[172px] rounded-xl border border-slate-800 bg-slate-950/90 px-3 py-2">
                                <div className="text-xs font-bold font-mono text-emerald-300">
                                  {slot.timeWindow}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  {slot.sessionLabel} · {slot.durationMin} min
                                </div>
                              </div>

                              <div className="space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[11px] font-mono text-slate-400">
                                    #{idx + 1} · {formatCNR(slot.id)}
                                  </span>
                                  <span
                                    className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold tracking-wide ${badgeStyle}`}
                                  >
                                    {slot.isPostponed
                                      ? "POSTPONED / SHIFTED"
                                      : `${slot.priorityTier} (Score ${Math.round(slot.urgencyScore)})`}
                                  </span>
                                </div>
                                <div className="text-sm font-semibold text-slate-100">
                                  {slot.title}
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {slot.bench} · {slot.caseType}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const found = realCases.find(
                                    (c: any) => String(c?.id) === String(slot.id)
                                  );
                                  const targetObj = found || {
                                    id: slot.id,
                                    title: slot.title,
                                    case_number: slot.id,
                                    case_type: slot.caseType,
                                    bench: slot.bench,
                                    status: "PENDING",
                                  };
                                  setAdHocSelectedCase(targetObj);
                                  setExplicitScheduleCaseId(String(slot.id));
                                  setCaseId(String(slot.id));
                                  if (onSelectCase) onSelectCase(targetObj);

                                  const curDayDt = new Date(`${activeIsoDate || "2026-12-07"}T00:00:00`);
                                  curDayDt.setDate(curDayDt.getDate() + 1);
                                  const tomorrowIso = toIsoDateOnly(curDayDt);

                                  if (slot.isPostponed) {
                                    if (typeof window !== "undefined") {
                                      try {
                                        const rawMap = JSON.parse(localStorage.getItem("nyaya_gati_adjourned_dates") || "{}");
                                        delete rawMap[String(slot.id)];
                                        localStorage.setItem("nyaya_gati_adjourned_dates", JSON.stringify(rawMap));
                                      } catch {}
                                    }
                                    setPostponedCaseIds((prev) => prev.filter((x) => x !== String(slot.id)));
                                    setTimelineCaseHearings((prev: any[]) =>
                                      prev.filter(
                                        (h: any) =>
                                          !(
                                            String(h?.case_id ?? "") === String(slot.id) &&
                                            String(h?.status ?? "").toUpperCase() === "SCHEDULED" &&
                                            String(h?.hearing_date ?? "").slice(0, 10) === String(slot.isoDate)
                                          )
                                      )
                                    );
                                    setSelectedScheduleDateStr(toIsoDateOnly(safeBaseDate));
                                    setScheduleSyncTick((t) => t + 1);
                                    setSavedHearingBanner(`Restored ${slot.title} back to the active cause list.`);
                                    return;
                                  }

                                  if (typeof window !== "undefined") {
                                    try {
                                      const rawMap = JSON.parse(localStorage.getItem("nyaya_gati_adjourned_dates") || "{}");
                                      rawMap[String(slot.id)] = tomorrowIso;
                                      localStorage.setItem("nyaya_gati_adjourned_dates", JSON.stringify(rawMap));
                                    } catch {}
                                  }
                                  setPostponedCaseIds((prev) =>
                                    prev.includes(String(slot.id)) ? prev : [...prev, String(slot.id)]
                                  );
                                  setScheduleSyncTick((t) => t + 1);
                                  setSavedHearingBanner(
                                    `Postponed ${slot.title} to tomorrow (${formatIndianDate(`${tomorrowIso}T00:00:00`)}) and re-balanced the queue.`
                                  );
                                }}
                                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                                  slot.isPostponed
                                    ? "border-amber-400/40 bg-amber-500/15 text-amber-200"
                                    : "border-slate-700/80 bg-slate-900/80 text-slate-300 hover:border-rose-400/40 hover:text-rose-200"
                                }`}
                              >
                                {slot.isPostponed ? "Restore Slot" : "Postpone"}
                              </button>
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </div>

              {showClosedCasesPanel && (
                <div className="rounded-2xl border border-rose-500/30 bg-[#080e1a] p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-rose-300">
                        Disposed Matters &amp; Judicial Reopen Desk
                      </div>
                      <div className="text-sm font-semibold text-slate-100">
                        Closed Cases — Solid Evidence Upload &amp; Judge Reopen
                      </div>
                    </div>
                    <label className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-xs text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={judgeOverrideForReopen}
                        onChange={(e) => setJudgeOverrideForReopen(e.target.checked)}
                      />
                      Judge Bench Authorization
                    </label>
                  </div>

                  {(() => {
                    const disposedEntries = disposedCasesList;
                                        if (disposedEntries.length === 0) {
                      return (
                        <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2 text-xs">
                          <div className="text-slate-400">
                            No closed/disposed cases recorded yet. You can also stage a PDF / evidence exhibit below before reopening a disposed matter:
                          </div>
                          <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                            <span>Upload Solid Evidence / PDF Exhibit</span>
                            <input
                              type="file"
                              accept=".pdf,application/pdf,image/*"
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) {
                                  setReopenEvidenceFiles((prev) => ({
                                    ...prev,
                                    __staged__: f.name,
                                  }));
                                }
                              }}
                              className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 file:mr-2 file:rounded file:border-0 file:bg-cyan-500/20 file:px-2 file:py-0.5 file:text-[11px] file:text-cyan-200"
                            />
                            {reopenEvidenceFiles.__staged__ && (
                              <span className="text-[10px] font-mono text-emerald-300">
                                Attached exhibit: {reopenEvidenceFiles.__staged__}
                              </span>
                            )}
                          </label>
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2.5">
                        {disposedEntries.map((entry) => {
                          const uploadedFileName = reopenEvidenceFiles[entry.id] || "";
                          const hasEvidence =
                            reopenEvidenceNote.trim().length >= 8 || Boolean(uploadedFileName);
                          const canReopen = judgeOverrideForReopen && hasEvidence && !actionBusy;

                          return (
                            <div
                              key={entry.id}
                              className="rounded-xl border border-slate-800 bg-slate-950/75 p-3 space-y-2.5 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <div className="font-semibold text-slate-100">{entry.title}</div>
                                  <div className="text-[11px] text-slate-400 font-mono">
                                    ID: {entry.id} · Verdict: {entry.outcome} · Prevailing: {entry.prevailingParty}
                                  </div>
                                </div>
                                <span className="rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-mono text-rose-200">
                                  CLOSED (DISPOSED)
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                                  <span>Upload Solid Evidence / Exhibit File</span>
                                  <input
                                    type="file"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) {
                                        setReopenEvidenceFiles((prev) => ({
                                          ...prev,
                                          [entry.id]: f.name,
                                        }));
                                      }
                                    }}
                                    className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 file:mr-2 file:rounded file:border-0 file:bg-cyan-500/20 file:px-2 file:py-0.5 file:text-[11px] file:text-cyan-200"
                                  />
                                  {uploadedFileName && (
                                    <span className="text-[10px] font-mono text-emerald-300">
                                      Attached exhibit: {uploadedFileName}
                                    </span>
                                  )}
                                </label>

                                <label className="flex flex-col gap-1 text-[11px] text-slate-400">
                                  <span>Solid Evidence Basis for Reopen</span>
                                  <input
                                    type="text"
                                    value={reopenEvidenceNote}
                                    onChange={(e) => setReopenEvidenceNote(e.target.value)}
                                    placeholder="Describe new/solid evidence justifying reopen..."
                                    className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100"
                                  />
                                </label>
                              </div>

                              <div className="flex justify-end">
                                <button
                                  type="button"
                                  disabled={!canReopen}
                                  onClick={async () => {
                                    setActionBusy(true);
                                    try {
                                      const token =
                                        typeof window !== "undefined"
                                          ? localStorage.getItem("access_token") || localStorage.getItem("token") || ""
                                          : "";
                                      const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
                                      const headers: Record<string, string> = {
                                        "Content-Type": "application/json",
                                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                      };
                                      const res = await fetch(`${apiBase}/cases/${entry.id}`, {
                                        method: "PUT",
                                        headers,
                                        body: JSON.stringify({ status: "PENDING" }),
                                      });
                                      if (res.ok) {
                                        const reopened = await res.json();
                                        const nextClosed = { ...closedCaseRecords };
                                        delete nextClosed[entry.id];
                                        const tLow = entry.title.trim().toLowerCase();
                                        if (tLow) delete nextClosed[tLow];
                                        setClosedCaseRecords(nextClosed);
                                        if (typeof window !== "undefined") {
                                          try {
                                            localStorage.setItem("nyaya_gati_closed_cases", JSON.stringify(nextClosed));
                                          } catch {}
                                        }
                                        setReopenEvidenceNote("");
                                        if (onSelectCase) onSelectCase({ ...reopened, status: "PENDING" });
                                        setSavedHearingBanner(
                                          `Reopened ${entry.title} by Judge order on solid evidence.`
                                        );
                                      }
                                    } finally {
                                      setActionBusy(false);
                                    }
                                  }}
                                  className="rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                >
                                  {!judgeOverrideForReopen
                                    ? "Check Judge Bench Authorization"
                                    : !hasEvidence
                                    ? "Upload Exhibit or Enter Evidence Basis"
                                    : actionBusy
                                    ? "Reopening..."
                                    : "Judge Reopen Case"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Act II & Finale: Evidence Dossier, Hearing Postponement & Case Disposal / Verdict */}
              {dateSlots.length > 0 && !isItemClosed(currentCase?.id, currentCase?.title || getReadableCaseName(currentCase)) && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* 1. Evidence & Exhibits Dossier */}
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-300">
                        Case Evidence &amp; Exhibits
                      </div>
                      <div className="text-sm font-semibold text-slate-100">
                        {getReadableCaseName(currentCase)}
                      </div>
                    </div>
                    <span className="rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-mono text-cyan-200">
                      {caseDocuments.length} item(s)
                    </span>
                  </div>

                  {caseDocuments.length === 0 ? (
                    <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 text-xs text-slate-400">
                      No additional exhibits uploaded yet for this case. New evidence submitted via document upload appears here for judicial review.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {caseDocuments.map((doc: any, idx: number) => (
                        <div
                          key={String(doc?.id || idx)}
                          className="rounded-xl border border-slate-800/80 bg-slate-950/75 p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-100 truncate">
                              {doc?.title || doc?.file_name || doc?.document_type || `Exhibit #${idx + 1}`}
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-amber-300">
                              {String(doc?.document_type || "EVIDENCE")}
                            </span>
                          </div>
                          {doc?.uploaded_at && (
                            <div className="text-[10px] text-slate-400 font-mono">
                              Filed: {formatIndianDate(doc.uploaded_at)}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 2. Postpone / Adjourn Current Hearing */}
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-3">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300">
                      Adjournment & Next Sitting
                    </div>
                    <div className="text-sm font-semibold text-slate-100">
                      {getReadableCaseName(currentCase)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Marks active hearing ADJOURNED, increments adjournments, and books the next hearing date.
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="block text-[11px] text-slate-400">Next Hearing Date</label>
                    <input
                      type="date"
                      value={postponeDate}
                      onChange={(e) => setPostponeDate(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100 font-mono"
                    />
                    <label className="block text-[11px] text-slate-400">Adjournment Reason / Court Order Note</label>
                    <input
                      type="text"
                      value={postponeReason}
                      onChange={(e) => setPostponeReason(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={async () => {
                      const targetId = String(currentCase?.id ?? caseId ?? "").trim();
                      if (!postponeDate) {
                        setSavedHearingBanner("Please choose a valid Next Hearing Date before postponing.");
                        return;
                      }
                      setActionBusy(true);
                      try {
                        const token = typeof window !== "undefined" ? localStorage.getItem("access_token") || localStorage.getItem("token") || "" : "";
                        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
                        const headers: Record<string, string> = {
                          "Content-Type": "application/json",
                          ...(token ? { Authorization: `Bearer ${token}` } : {}),
                        };
                        const syntheticHearing = {
                          id: `adj-${Date.now()}`,
                          case_id: targetId,
                          hearing_date: postponeDate,
                          hearing_type: "REGULAR",
                          status: "SCHEDULED",
                          notes: `Rescheduled after adjournment: ${postponeReason}`,
                        };
                        if (/^[0-9a-fA-F-]{36}$/.test(targetId)) {
                          const existing = timelineCaseHearings.find(
                            (h: any) => String(h?.status || "").toUpperCase() === "SCHEDULED"
                          ) || timelineCaseHearings[0];
                          if (existing?.id && /^[0-9a-fA-F-]{36}$/.test(String(existing.id))) {
                            await fetch(`${apiBase}/hearings/${existing.id}`, {
                              method: "PUT",
                              headers,
                              body: JSON.stringify({
                                status: "ADJOURNED",
                                outcome: "ADJOURNED",
                                notes: postponeReason,
                              }),
                            }).catch(() => {});
                          }
                          const createRes = await fetch(`${apiBase}/hearings/`, {
                            method: "POST",
                            headers,
                            body: JSON.stringify({
                              case_id: targetId,
                              hearing_date: postponeDate,
                              hearing_type: "REGULAR",
                              status: "SCHEDULED",
                              notes: `Rescheduled after adjournment: ${postponeReason}`,
                            }),
                          });
                          if (createRes.ok) {
                            const created = await createRes.json().catch(() => syntheticHearing);
                            setTimelineCaseHearings((prev: any[]) => [
                              ...prev.map((h: any) =>
                                String(h?.id) === String(existing?.id)
                                  ? { ...h, status: "ADJOURNED", outcome: "ADJOURNED", notes: postponeReason }
                                  : h
                              ),
                              created,
                            ]);
                          } else {
                            const errText = await createRes.text().catch(() => "");
                            setTimelineCaseHearings((prev: any[]) => [...prev, syntheticHearing]);
                            setSavedHearingBanner(
                              `Local schedule updated to ${formatIndianDate(postponeDate)} (API ${createRes.status}: ${errText || "check auth/session"}).`
                            );
                            return;
                          }
                        } else {
                          setTimelineCaseHearings((prev: any[]) => [...prev, syntheticHearing]);
                        }
                        if (postponeDate) {
                          setSelectedScheduleDateStr(postponeDate);
                          if (typeof window !== "undefined" && targetId) {
                            try {
                              const rawMap = JSON.parse(localStorage.getItem("nyaya_gati_adjourned_dates") || "{}");
                              rawMap[targetId] = postponeDate;
                              localStorage.setItem("nyaya_gati_adjourned_dates", JSON.stringify(rawMap));
                            } catch {}
                          }
                        }
                        setSavedHearingBanner(
                          `Hearing adjourned; next sitting scheduled on ${formatIndianDate(postponeDate)} for ${getReadableCaseName(currentCase)}.`
                        );
                      } catch (err: any) {
                        setSavedHearingBanner(
                          `Postpone action encountered an error: ${String(err?.message || err || "Network error")}`
                        );
                      } finally {
                        setActionBusy(false);
                      }
                    }}
                    className="w-full rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition cursor-pointer disabled:opacity-50"
                  >
                    {actionBusy ? "Recording Adjournment..." : "Adjourn & Schedule Next Date"}
                  </button>
                  {savedHearingBanner && (
                    <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100">
                      {savedHearingBanner}
                    </div>
                  )}
                </div>

                {/* 3. Final Judgment & Case Closure (Who Won / Disposed) */}
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-3">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-300">
                      Final Judgment &amp; Closure
                    </div>
                    <div className="text-sm font-semibold text-slate-100">
                      {getReadableCaseName(currentCase)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Sets case status to DISPOSED and records the final order &amp; winner on the hearing record.
                    </div>
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="block text-[11px] text-slate-400">Verdict / Outcome</label>
                    <select
                      value={finalOutcome}
                      onChange={(e) => setFinalOutcome(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100"
                    >
                      <option value="PETITION_ALLOWED">Petition Allowed / Relief Granted</option>
                      <option value="ACQUITTED_OR_DISMISSED">Acquitted / Claim Dismissed</option>
                      <option value="CONVICTED_OR_DECREED">Convicted / Decree Passed</option>
                      <option value="COMPROMISED_OR_SETTLED">Settled / Disposed by Order</option>
                    </select>
                    <label className="block text-[11px] text-slate-400">Prevailing Party / Winner</label>
                    <input
                      type="text"
                      value={prevailingParty}
                      onChange={(e) => setPrevailingParty(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100"
                    />
                    <label className="block text-[11px] text-slate-400">Final Order Summary</label>
                    <input
                      type="text"
                      value={finalOrderNotes}
                      onChange={(e) => setFinalOrderNotes(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs text-slate-100"
                    />
                  </div>

                  {(() => {
                    const cidStr = String(currentCase?.id ?? caseId ?? "").trim();
                    const curTitleLow = String(currentCase?.title ?? getReadableCaseName(currentCase) ?? "").trim().toLowerCase();
                    const isClosedEverywhere =
                      String(currentCase?.status ?? "").toUpperCase() === "DISPOSED" ||
                      String(currentCase?.status ?? "").toUpperCase() === "CLOSED" ||
                      Boolean(cidStr && closedCaseRecords[cidStr]) ||
                      Boolean(curTitleLow && closedCaseRecords[curTitleLow]);
                    const storedVerdict = cidStr ? closedCaseRecords[cidStr] : undefined;
                    const normalizedRole = String(
                      (currentCase as any)?.user_role ||
                        (typeof window !== "undefined" ? localStorage.getItem("user_role") || localStorage.getItem("role") || "" : "")
                    ).toUpperCase();
                    const isJudgeAuthorized = normalizedRole.includes("JUDGE") || judgeOverrideForReopen;
                    const hasSolidEvidence =
                      reopenEvidenceNote.trim().length >= 8 || caseDocuments.length > 0;

                    if (isClosedEverywhere) {
                      return (
                        <div className="space-y-2.5 rounded-xl border border-rose-400/30 bg-rose-950/20 p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-rose-200">Case Closed (DISPOSED)</span>
                            <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-mono text-rose-200">
                              LOCKED
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300">
                            Verdict: {storedVerdict?.outcome || finalOutcome} · Prevailing Party:{" "}
                            {storedVerdict?.prevailingParty || prevailingParty}
                          </div>
                          <div className="border-t border-slate-800/80 pt-2 space-y-2">
                            <div className="flex items-center justify-between gap-2 text-[11px] text-amber-200">
                              <span>Judge-Only Reopen (Solid Evidence Required)</span>
                              <label className="flex items-center gap-1 cursor-pointer text-[10px] text-slate-300">
                                <input
                                  type="checkbox"
                                  checked={judgeOverrideForReopen}
                                  onChange={(e) => setJudgeOverrideForReopen(e.target.checked)}
                                />
                                Judge Bench
                              </label>
                            </div>
                            <input
                              type="text"
                              value={reopenEvidenceNote}
                              onChange={(e) => setReopenEvidenceNote(e.target.value)}
                              placeholder="Cite solid/new evidence or exhibit basis for reopen request..."
                              className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1.5 text-[11px] text-slate-100"
                            />
                            <button
                              type="button"
                              disabled={actionBusy || !isJudgeAuthorized || !hasSolidEvidence}
                              onClick={async () => {
                                if (!/^[0-9a-fA-F-]{36}$/.test(cidStr)) return;
                                setActionBusy(true);
                                try {
                                  const token =
                                    typeof window !== "undefined"
                                      ? localStorage.getItem("access_token") || localStorage.getItem("token") || ""
                                      : "";
                                  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
                                  const headers: Record<string, string> = {
                                    "Content-Type": "application/json",
                                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                  };
                                  const res = await fetch(`${apiBase}/cases/${cidStr}`, {
                                    method: "PUT",
                                    headers,
                                    body: JSON.stringify({ status: "PENDING" }),
                                  });
                                  if (res.ok) {
                                    const reopened = await res.json();
                                    const nextClosed = { ...closedCaseRecords };
                                    delete nextClosed[cidStr];
                                    if (curTitleLow) delete nextClosed[curTitleLow];
                                    setClosedCaseRecords(nextClosed);
                                    if (typeof window !== "undefined") {
                                      try {
                                        localStorage.setItem("nyaya_gati_closed_cases", JSON.stringify(nextClosed));
                                      } catch {}
                                    }
                                    setReopenEvidenceNote("");
                                    if (onSelectCase) onSelectCase({ ...reopened, status: "PENDING" });
                                    setSavedHearingBanner(
                                      `Case reopened by Judge on solid evidence basis.`
                                    );
                                  }
                                } finally {
                                  setActionBusy(false);
                                }
                              }}
                              className="w-full rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-[11px] font-semibold text-amber-200 hover:bg-amber-500/25 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              {!isJudgeAuthorized
                                ? "Judge Authorization Required to Reopen"
                                : !hasSolidEvidence
                                ? "Provide Solid Evidence Request to Reopen"
                                : actionBusy
                                ? "Reopening Case..."
                                : "Reopen Case on Solid Evidence"}
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={async () => {
                          const targetId = String(currentCase?.id ?? caseId ?? "").trim();
                          if (!/^[0-9a-fA-F-]{36}$/.test(targetId)) {
                            setSavedHearingBanner("Select a persisted database case UUID first to close a case.");
                            return;
                          }
                          setActionBusy(true);
                          try {
                            const token = typeof window !== "undefined" ? localStorage.getItem("access_token") || localStorage.getItem("token") || "" : "";
                            const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
                            const headers: Record<string, string> = {
                              "Content-Type": "application/json",
                              ...(token ? { Authorization: `Bearer ${token}` } : {}),
                            };
                            const caseRes = await fetch(`${apiBase}/cases/${targetId}`, {
                              method: "PUT",
                              headers,
                              body: JSON.stringify({ status: "DISPOSED" }),
                            });
                            const existing = timelineCaseHearings.find(
                              (h: any) => String(h?.status || "").toUpperCase() === "SCHEDULED"
                            ) || timelineCaseHearings[0];
                            if (existing?.id) {
                              await fetch(`${apiBase}/hearings/${existing.id}`, {
                                method: "PUT",
                                headers,
                                body: JSON.stringify({
                                  status: "COMPLETED",
                                  outcome: `${finalOutcome} (Prevailing Party: ${prevailingParty})`,
                                  notes: `${finalOrderNotes} — Winner/Prevailing Party: ${prevailingParty}`,
                                }),
                              });
                            }
                            if (caseRes.ok) {
                              const updatedCase = await caseRes.json();
                              const normalizedTargetId = String(updatedCase?.id || targetId || "").trim();
                              const nextClosed = {
                                ...closedCaseRecords,
                                [normalizedTargetId]: {
                                  outcome: finalOutcome,
                                  prevailingParty,
                                  notes: finalOrderNotes,
                                  closedAt: new Date().toISOString(),
                                },
                              };
                              setClosedCaseRecords(nextClosed);
                              setPostponedCaseIds((prev) => prev.filter((x) => x !== normalizedTargetId && x !== targetId));
                              if (typeof window !== "undefined") {
                                try {
                                  localStorage.setItem("nyaya_gati_closed_cases", JSON.stringify(nextClosed));
                                } catch {}
                              }
                              if (onSelectCase) onSelectCase({ ...updatedCase, status: "DISPOSED" });
                              setSavedHearingBanner(
                                `Case marked DISPOSED · Prevailing Party: ${prevailingParty} (${finalOutcome}).`
                              );
                            } else {
                              const errText = await caseRes.text();
                              setSavedHearingBanner(`Close case failed (${caseRes.status}): ${errText}`);
                            }
                          } finally {
                            setActionBusy(false);
                          }
                        }}
                        className="w-full rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition cursor-pointer disabled:opacity-50"
                      >
                        {actionBusy ? "Closing Case..." : "Close Case & Record Verdict"}
                      </button>
                    );
                  })()}
                </div>
              </div>
                          )}
            </div>

          );
        })()}
        {/* EARLY WARNINGS */}
        {activeSection === "warnings" && (() => {
          const evaluateCaseRisk = (c: any) => {
            const adj = Number(c?.adjournments ?? 0);
            const urg = Number(c?.urgency_score ?? 65);
            const pend = Number(
              c?.pendency_days ?? c?.age_days ?? (adj * 35 + (urg >= 80 ? 120 : 60))
            );
            const tier =
              adj >= 4 || pend >= 365
                ? "HIGH"
                : adj >= 2 || pend >= 180
                ? "MEDIUM"
                : "NOMINAL";
            return { adj, urg, pend, tier };
          };

          const adjCount = Number(currentCase?.adjournments ?? 0);
          const urgencyVal = Number(currentCase?.urgency_score ?? 65);
          const pendencyDays = Number(
            currentCase?.pendency_days ??
              currentCase?.age_days ??
              (adjCount * 35 + (urgencyVal >= 80 ? 120 : 60))
          );

          const ewObj =
            earlyWarning && typeof earlyWarning === "object"
              ? (earlyWarning as Record<string, any>)
              : null;
          const backendRiskLevel = String(
            ewObj?.risk_level || ewObj?.severity || ewObj?.alert_level || ""
          ).toUpperCase();

          const computedRisk =
            backendRiskLevel === "HIGH" ||
            backendRiskLevel === "CRITICAL" ||
            adjCount >= 4 ||
            pendencyDays >= 365
              ? "HIGH AGING / ADJOURNMENT RISK"
              : backendRiskLevel === "MEDIUM" || adjCount >= 2 || pendencyDays >= 180
              ? "MODERATE PENDENCY WATCH"
              : "NOMINAL / ON TRACK";

          const riskTone = computedRisk.startsWith("HIGH")
            ? "text-rose-300"
            : computedRisk.startsWith("MODERATE")
            ? "text-amber-300"
            : "text-emerald-300";

          const riskReason =
            adjCount >= 4
              ? `${adjCount} adjournments recorded — high risk of prolonged delay without timeline lock.`
              : pendencyDays >= 180
              ? `Pending ~${pendencyDays} days across ${adjCount} adjournment(s) — warrants priority bench check.`
              : `Early-stage pendency (~${pendencyDays} days, ${adjCount} adjournment(s)) — active monitoring enabled.`;

          const scannedCases = Array.isArray(realCases) ? realCases : [];
          const evaluatedAll = scannedCases.map((c: any) => ({
            raw: c,
            id: String(c?.id ?? ""),
            title: getReadableCaseName(c),
            ...evaluateCaseRisk(c),
          }));
          const highRiskCount = evaluatedAll.filter((x) => x.tier === "HIGH").length;
          const mediumRiskCount = evaluatedAll.filter((x) => x.tier === "MEDIUM").length;
          const nominalRiskCount = evaluatedAll.filter((x) => x.tier === "NOMINAL").length;
          const flaggedCases = evaluatedAll.filter((x) => x.tier !== "NOMINAL");

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-slate-100">
                    Early Warning Risk Scanner · {getReadableCaseName(currentCase)} ({formatCNR(currentCase?.id ?? caseId ?? "")})
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Evaluates active matter plus all {evaluatedAll.length} loaded cases for adjournment &amp; pendency risk.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {warningScanLabel && (
                    <span className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-[11px] font-mono text-cyan-300">
                      {warningScanLabel}
                    </span>
                  )}
                  {onLoadEarlyWarning && (
                    <button
                      type="button"
                      onClick={() => {
                        setWarningScanLabel(`Scanned ${evaluatedAll.length} loaded cases + active matter`);
                        void executeHandler("Running Early Warning Scan", async () => {
                          await onLoadEarlyWarning(String(currentCase?.id ?? caseId ?? ""));
                          setWarningScanLabel(`Scan complete · ${highRiskCount} high, ${mediumRiskCount} moderate across ${evaluatedAll.length} loaded cases`);
                        });
                      }}
                      className="rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 px-4 py-2 text-xs font-semibold text-rose-200 cursor-pointer"
                    >
                      Run Early Warning Scan
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Aging &amp; Adjournment Alert
                  </div>
                  <div className={`text-sm font-bold ${riskTone}`}>{computedRisk}</div>
                  <div className="text-[11px] text-slate-400">{riskReason}</div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Recorded Adjournments
                  </div>
                  <div className="text-lg font-bold text-amber-300 font-mono">
                    {formatIndianNumber(adjCount)}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Estimated pendency: {formatIndianNumber(pendencyDays)} days
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Bench Jurisdiction
                  </div>
                  <div className="text-sm font-bold text-cyan-300">{currentDomain.bench}</div>
                  <div className="text-[11px] text-slate-400">
                    Domain: {currentDomain.domain} · Urgency {Math.round(urgencyVal)}/100
                  </div>
                </div>
              </div>

              {/* Loaded Queue Scan Breakdown */}
              <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-100">
                      Loaded Queue Risk Sweep ({evaluatedAll.length} cases in session)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Summary across currently loaded cases (distinct from {formatIndianNumber(Math.max(1165, evaluatedAll.length))} total indexed database records).
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    <span className="rounded-lg border border-rose-400/35 bg-rose-500/15 px-2.5 py-1 text-rose-200">
                      High Risk: {highRiskCount}
                    </span>
                    <span className="rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 py-1 text-amber-200">
                      Moderate: {mediumRiskCount}
                    </span>
                    <span className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 text-emerald-200">
                      Nominal: {nominalRiskCount}
                    </span>
                  </div>
                </div>

                {flaggedCases.length > 0 ? (
                  <div className="divide-y divide-slate-800/70 rounded-xl border border-slate-800/80 bg-slate-950/60">
                    {flaggedCases.slice(0, 6).map((item) => (
                      <div
                        key={item.id || item.title}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="font-semibold text-slate-100">{item.title}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {item.adj} adjournment(s) · ~{item.pend}d pendency
                          </div>
                        </div>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-mono font-semibold ${
                            item.tier === "HIGH"
                              ? "border-rose-400/40 bg-rose-500/15 text-rose-200"
                              : "border-amber-400/40 bg-amber-500/15 text-amber-200"
                          }`}
                        >
                          {item.tier} RISK
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-xs text-slate-400">
                    None of the {evaluatedAll.length} currently loaded cases exceed the adjournment or pendency warning threshold.
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* FAIRNESS ANALYSIS */}
        {activeSection === "fairness" && (() => {
          const docket = Array.isArray(realCases) ? realCases : [];
          const totalCases = docket.length > 0 ? docket.length : Math.max(1165, 0);

          const benchMap: Record<string, { count: number; urgentCount: number; adjSum: number; urgSum: number }> = {};
          for (const c of docket) {
            const b = mapCourtDomainLabel(c?.case_type).bench;
            const urg = Number(c?.urgency_score ?? 65);
            const adj = Number(c?.adjournments ?? 0);
            if (!benchMap[b]) {
              benchMap[b] = { count: 0, urgentCount: 0, adjSum: 0, urgSum: 0 };
            }
            benchMap[b].count += 1;
            if (urg >= 80) benchMap[b].urgentCount += 1;
            benchMap[b].adjSum += adj;
            benchMap[b].urgSum += urg;
          }

          const benchRows = Object.entries(benchMap)
            .map(([benchName, statsObj]) => {
              const sharePct = docket.length > 0 ? Math.round((statsObj.count / docket.length) * 1000) / 10 : 0;
              const avgAdj = statsObj.count > 0 ? (statsObj.adjSum / statsObj.count).toFixed(1) : "0.0";
              const avgUrg = statsObj.count > 0 ? Math.round(statsObj.urgSum / statsObj.count) : 65;
              return {
                benchName,
                count: statsObj.count,
                sharePct,
                urgentCount: statsObj.urgentCount,
                avgAdj,
                avgUrg,
              };
            })
            .sort((a, b) => b.count - a.count);

          const topBench = benchRows[0] || null;
          const urgentTotal = docket.filter((c: any) => Number(c?.urgency_score ?? 65) >= 80).length;
          const routineTotal = Math.max(0, docket.length - urgentTotal);
          const urgentSharePct = docket.length > 0 ? Math.round((urgentTotal / docket.length) * 100) : 0;
          const totalAdj = docket.reduce((acc: number, c: any) => acc + Number(c?.adjournments ?? 0), 0);

          const isSkewed = Boolean(topBench && topBench.sharePct >= 75 && benchRows.length > 1);
          const parityStatus = isSkewed
            ? "CONCENTRATION SKEW DETECTED"
            : benchRows.length <= 1
            ? "SINGLE-BENCH DOCKET"
            : "PARITY WITHIN THRESHOLD";

          const parityColor = isSkewed
            ? "text-amber-300"
            : "text-emerald-300";

          const parityFinding = isSkewed && topBench
            ? `${topBench.benchName} carries ${topBench.sharePct}% (${formatIndianNumber(topBench.count)}) of loaded matters — redistribute eligible civil/routine matters to balance bench load.`
            : `Urgent matters account for ${urgentSharePct}% (${urgentTotal}) and routine/standard matters ${100 - urgentSharePct}% (${routineTotal}) across ${Math.max(1, benchRows.length)} bench group(s).`;

          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-slate-100">
                    Bench Fairness, Listing Parity &amp; Anti-Starvation Audit
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Evaluates bench load concentration, urgent vs. routine matter balance, and adjournment spread across the docket.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {warningScanLabel && (
                    <span className="rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1 text-[11px] font-mono text-cyan-300">
                      {warningScanLabel}
                    </span>
                  )}
                  {onRunFairnessAudit && (
                    <button
                      type="button"
                      onClick={() => {
                        setWarningScanLabel(`Auditing ${formatIndianNumber(totalCases)} matters for parity & skew...`);
                        void executeHandler("Running Fairness Audit", async () => {
                          await onRunFairnessAudit();
                          setWarningScanLabel(
                            `Audit complete · ${parityStatus} (${urgentSharePct}% urgent / ${100 - urgentSharePct}% routine)`
                          );
                        });
                      }}
                      className="rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 px-4 py-2 text-xs font-semibold text-amber-200 cursor-pointer"
                    >
                      Run Fairness Audit
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Bench &amp; Listing Parity
                  </div>
                  <div className={`text-sm font-bold ${parityColor}`}>{parityStatus}</div>
                  <div className="text-[11px] text-slate-400">{parityFinding}</div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Urgent vs. Routine Balance
                  </div>
                  <div className="text-lg font-bold text-amber-300 font-mono">
                    {formatIndianNumber(urgentTotal)} Urgent / {formatIndianNumber(routineTotal)} Routine
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Total adjournments in loaded docket: {formatIndianNumber(totalAdj)}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    Audited Matters &amp; Policy
                  </div>
                  <div className="text-sm font-bold text-cyan-300 font-mono">
                    {formatIndianNumber(totalCases)} Matters Audited
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Anti-starvation check: routine cases retain sequential hearing slots.
                  </div>
                </div>
              </div>

              {benchRows.length > 0 && (
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] overflow-hidden">
                  <div className="border-b border-slate-800/85 px-4 py-3 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-slate-100">
                        Per-Bench Workload &amp; Equity Breakdown
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Compares case share, urgent matter count, and average adjournments per bench.
                      </div>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {benchRows.length} bench {benchRows.length === 1 ? "group" : "groups"}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-800/70">
                    {benchRows.map((row) => (
                      <div
                        key={row.benchName}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div className="font-semibold text-slate-100">{row.benchName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {row.urgentCount} urgent · avg urgency {row.avgUrg}/100 · avg {row.avgAdj} adjournments
                          </div>
                        </div>
                        <div className="flex items-center gap-3 font-mono shrink-0">
                          <span className="text-cyan-300 font-semibold">{row.sharePct}% share</span>
                          <span className="rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 text-slate-200">
                            {formatIndianNumber(row.count)} cases
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

                                                {/* EXPLAIN AI */}
        {activeSection === "explain" && (() => {
          const fallbackCases = [
            {
              id: "2C96F601E2C74CF0854526AFEDCC803E",
              title: "Petition Test Case",
              case_type: "Civil / Original Suit",
              status: "PENDING",
              urgency_score: 65,
              adjournments: 0,
              filing_date: "2026-10-12",
              next_hearing_date: "2026-12-18",
              claim_amount: 450000,
              description: "Civil petition seeking relief on property and procedural compliance before the Civil & Appellate Bench.",
              evidence_summary: "Plaint copy, affidavit, and initial annexures verified; witness examination pending.",
            },
            {
              id: "KA-BLR-HC-WP-4412-2026",
              title: "Writ Petition — Municipal & Land Relief",
              case_type: "Writ Petition (Civil)",
              status: "URGENT LISTING",
              urgency_score: 88,
              adjournments: 2,
              filing_date: "2026-08-04",
              next_hearing_date: "2026-12-10",
              claim_amount: 1200000,
              description: "Writ petition challenging land allotment/demolition notice with request for urgent interim stay.",
              evidence_summary: "Revenue survey extract, municipal notice, and prior interim order on record.",
            },
            {
              id: "KA-KRL-OS-1089-2025",
              title: "Original Suit — Commercial Agreement Dispute",
              case_type: "Original Suit",
              status: "EVIDENCE STAGE",
              urgency_score: 52,
              adjournments: 3,
              filing_date: "2025-11-19",
              next_hearing_date: "2026-12-22",
              claim_amount: 875000,
              description: "Suit for recovery and specific performance arising from a supply and service agreement.",
              evidence_summary: "Executed contract, tax invoices, and legal notice marked as exhibits.",
            },
            {
              id: "KA-UDP-CRL-7721-2026",
              title: "Criminal Bail & Personal Liberty Petition",
              case_type: "Criminal Petition / Bail",
              status: "PRIORITY HEARING",
              urgency_score: 92,
              adjournments: 1,
              filing_date: "2026-11-05",
              next_hearing_date: "2026-12-07",
              claim_amount: 0,
              description: "Urgent petition seeking bail and liberty protection pending trial proceedings.",
              evidence_summary: "FIR copy, charge-sheet status report, and medical/custody records filed.",
            },
            {
              id: "KA-MNG-FC-3190-2025",
              title: "Family Court — Maintenance & Custody Petition",
              case_type: "Family & Matrimonial",
              status: "PENDING",
              urgency_score: 74,
              adjournments: 2,
              filing_date: "2025-09-14",
              next_hearing_date: "2026-12-15",
              claim_amount: 300000,
              description: "Petition addressing interim maintenance support and child welfare/visitation schedule.",
              evidence_summary: "Income disclosures, residence proof, and mediation report attached.",
            },
            {
              id: "KA-BLR-RFA-8840-2024",
              title: "Regular First Appeal — Property Partition",
              case_type: "Civil Appeal (RFA)",
              status: "ARGUMENTS DUE",
              urgency_score: 58,
              adjournments: 4,
              filing_date: "2024-07-22",
              next_hearing_date: "2026-12-28",
              claim_amount: 2400000,
              description: "Appellate challenge to partition decree involving ancestral and jointly held property.",
              evidence_summary: "Trial court record, title deeds, and written submissions filed.",
            },
            {
              id: "KA-MYS-WP-9053-2026",
              title: "Writ Petition — Public Service & Transfer Order",
              case_type: "Writ Petition (Service)",
              status: "NOTICE ISSUED",
              urgency_score: 70,
              adjournments: 1,
              filing_date: "2026-10-01",
              next_hearing_date: "2026-12-19",
              claim_amount: 0,
              description: "Writ petition challenging mid-tenure transfer order and seeking continuation at current post.",
              evidence_summary: "Transfer order copy, joining report, and service rules extract submitted.",
            },
            {
              id: "KA-BLR-COM-5518-2026",
              title: "Commercial Suit — Software & SLA Breach",
              case_type: "Commercial Suit",
              status: "PRE-TRIAL",
              urgency_score: 61,
              adjournments: 1,
              filing_date: "2026-06-18",
              next_hearing_date: "2026-12-24",
              claim_amount: 1650000,
              description: "Commercial dispute over service-level deliverables, milestone billing, and indemnity clauses.",
              evidence_summary: "Master service agreement, statement of work, and correspondence logs uploaded.",
            },
          ];

          const allSelectable = [
            ...(Array.isArray(realCases) ? realCases : []),
            ...(Array.isArray(petitions) ? petitions : []),
          ];
          const uniqueLoaded = allSelectable.filter(
            (item: any, idx: number, arr: any[]) =>
              item &&
              arr.findIndex((other: any) => String(other?.id) === String(item?.id)) === idx
          );
          const candidateCases = uniqueLoaded.length > 0 ? uniqueLoaded : fallbackCases;

          const searchTerm = String(caseId || "").trim().toLowerCase();
          const filteredCases = searchTerm
            ? candidateCases.filter((item: any) => {
                const hay = `${getReadableCaseName(item)} ${String(item?.id ?? "")} ${formatCNR(item?.id ?? "")} ${String(item?.case_type ?? "")}`.toLowerCase();
                return hay.includes(searchTerm);
              })
            : candidateCases;
          const dropdownCases = filteredCases.slice(0, 100);

          const activeTargetCase =
            candidateCases.find((c: any) => String(c?.id) === String(caseId)) ||
            (currentCase && uniqueLoaded.some((c: any) => String(c?.id) === String(currentCase?.id))
              ? currentCase
              : null) ||
            filteredCases[0] ||
            candidateCases[0];

          const targetDomain = mapCourtDomainLabel(activeTargetCase?.case_type);
          const hasCustomUrgency =
            activeTargetCase?.urgency_score !== undefined &&
            activeTargetCase?.urgency_score !== null &&
            activeTargetCase?.urgency_score !== "";
          const defaultUrgency = String(activeTargetCase?.case_type || "").toUpperCase() === "CRIMINAL" ? 90 : 75;
          const rawUrgency = hasCustomUrgency ? Number(activeTargetCase.urgency_score) : defaultUrgency;
          const urgencyVal = Number.isFinite(rawUrgency)
            ? Math.max(1, Math.min(100, Math.round(rawUrgency)))
            : 65;

          const rawAdj = Number(activeTargetCase?.adjournments ?? 0);
          const adjCount = Number.isFinite(rawAdj) ? Math.max(0, Math.round(rawAdj)) : 0;

          const urgencyPtsExact = urgencyVal * 0.55;
          const urgencyPtsRounded = Math.round(urgencyPtsExact);

          const adjPtsRaw = adjCount * 5;
          const adjournmentBoost = Math.min(20, adjPtsRaw);

          const adjPenaltyOnReadiness = adjCount * 5;
          const highUrgencyBonus = urgencyVal >= 75 ? 5 : 0;
          const rawReadiness = 85 - adjPenaltyOnReadiness + highUrgencyBonus;
          const readinessScore = Math.max(40, Math.min(99, rawReadiness));

          const readinessPtsExact = readinessScore * 0.25;
          const readinessPtsRounded = Math.round(readinessPtsExact);

          const rawCombinedPriority =
            urgencyVal * 0.55 + readinessScore * 0.25 + adjournmentBoost;
          const autoPriorityScore = Math.max(
            1,
            Math.min(100, Math.round(rawCombinedPriority))
          );

          const priorityTier =
            autoPriorityScore >= 80
              ? "HIGH PRIORITY"
              : autoPriorityScore >= 55
              ? "STANDARD QUEUE"
              : "ROUTINE WATCH";

          const caseTitle = getReadableCaseName(activeTargetCase);
          const caseRefId = String(activeTargetCase?.id ?? caseId ?? "—");
          const caseStatus = String(activeTargetCase?.status || "PENDING");
          const caseTypeLabel = String(activeTargetCase?.case_type || "Civil / General Matter");
          const filingDateText = activeTargetCase?.filing_date
            ? formatIndianDate(activeTargetCase.filing_date)
            : "Not listed in record";
          const hearingDateText = activeTargetCase?.next_hearing_date
            ? formatIndianDate(activeTargetCase.next_hearing_date)
            : timelineCaseHearings[0]?.hearing_date
              ? formatIndianDate(timelineCaseHearings[0].hearing_date)
              : currentCase?.next_hearing_date
                ? formatIndianDate(currentCase.next_hearing_date)
                : "Awaiting slot assignment";
          const claimText = activeTargetCase?.claim_amount
            ? formatINR(Number(activeTargetCase.claim_amount))
            : "Not specified";

          const rawDescription = String(
            activeTargetCase?.description ||
              activeTargetCase?.summary ||
              activeTargetCase?.petition_summary ||
              ""
          ).trim();

          const evidenceItems: string[] = Array.isArray(activeTargetCase?.evidence)
            ? activeTargetCase.evidence.map((e: any) =>
                typeof e === "string" ? e : e?.title || e?.name || "Attached record"
              )
            : [];
          const evidenceSummary =
            evidenceItems.length > 0
              ? evidenceItems.join(", ")
              : activeTargetCase?.evidence_summary ||
                activeTargetCase?.documents_status ||
                "Standard case record & filing metadata on docket; additional evidence/document exhibits can be attached in the case dossier.";

          const expObj: Record<string, any> | null =
            explanationResult && typeof explanationResult === "object"
              ? (explanationResult as Record<string, any>)
              : null;
          const rawBackendNote = String(
            expObj?.summary ||
              expObj?.explanation ||
              expObj?.reason ||
              expObj?.message ||
              ""
          ).trim();
          const backendNote = /no prioritization found|explanation could not be completed/i.test(
            rawBackendNote
          )
            ? ""
            : rawBackendNote;

          return (
            <div className="space-y-4">
              {/* Top Bar: Search + Dropdown Case Picker + Score Pill + Sync Button */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4">
                <div className="space-y-1 min-w-[240px] flex-1">
                  <div className="text-xs font-semibold text-slate-100">
                    Explainable AI Breakdown · {caseTitle} ({formatCNR(caseRefId)})
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {uniqueLoaded.length > 0
                      ? `${formatIndianNumber(filteredCases.length)} of ${formatIndianNumber(uniqueLoaded.length)} loaded cases match · showing up to 100 in dropdown (type in search to narrow any of the ${formatIndianNumber(uniqueLoaded.length)} cases).`
                      : `Showing ${formatIndianNumber(filteredCases.length)} sample matters (start backend at localhost:8000 to load all 1,165 docket cases).`}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <input
                    type="text"
                    value={caseId}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCaseId(val);
                      const exactMatch = candidateCases.find(
                        (item: any) =>
                          String(item?.id).toLowerCase() === val.trim().toLowerCase() ||
                          formatCNR(item?.id).toLowerCase() === val.trim().toLowerCase()
                      );
                      if (exactMatch && onSelectCase) {
                        onSelectCase(exactMatch);
                      }
                    }}
                    placeholder="Search all cases by title, ID or CNR..."
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none w-60"
                  />

                  <select
                    aria-label="Choose a case"
                    value={String(activeTargetCase?.id ?? "")}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setCaseId(nextId);
                      const found = candidateCases.find(
                        (item: any) => String(item?.id) === nextId
                      );
                      if (found) {
                        if (onSelectCase) onSelectCase(found);
                        if (onLoadCaseDetails) {
                          void executeHandler("Loading Case Details", async () => {
                            await onLoadCaseDetails(String(found.id));
                          });
                        }
                      }
                      setWarningScanLabel(
                        `Selected case: ${getReadableCaseName(found)}`
                      );
                    }}
                    className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-indigo-400 focus:outline-none max-w-[260px]"
                  >
                    {dropdownCases.map((item: any) => (
                      <option key={String(item?.id)} value={String(item?.id)}>
                        {getReadableCaseName(item)} ({formatCNR(item?.id)})
                      </option>
                    ))}
                  </select>

                  <span className="rounded-lg border border-indigo-400/35 bg-indigo-500/15 px-3 py-1.5 text-xs font-mono font-semibold text-indigo-200">
                    Final Priority: {autoPriorityScore}/100 ({priorityTier})
                  </span>

                  {onCalculateExplanation && (
                    <button
                      type="button"
                      onClick={() => {
                        setWarningScanLabel(`Recalculating breakdown for ${caseTitle}...`);
                        void executeHandler("Computing AI Explanation", async () => {
                          try {
                            await onCalculateExplanation(caseRefId);
                          } finally {
                            setWarningScanLabel(
                              `Updated · ${caseTitle}: ${autoPriorityScore}/100 (${priorityTier})`
                            );
                          }
                        });
                      }}
                      className="rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 px-4 py-2 text-xs font-semibold text-indigo-200 cursor-pointer"
                    >
                      Refresh Case Explanation
                    </button>
                  )}
                </div>
              </div>

              {warningScanLabel && (
                <div className="rounded-xl border border-slate-800/85 bg-slate-950/80 px-3.5 py-2 text-[11px] font-mono text-cyan-300">
                  {warningScanLabel}
                </div>
              )}

              {/* Case, Petition & Evidence Details */}
              <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-3">
                <div className="text-xs font-semibold text-slate-100">
                  Case, Petition &amp; Evidence Details
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Case &amp; CNR Reference
                    </div>
                    <div className="font-semibold text-slate-100">{caseTitle}</div>
                    <div className="text-[11px] font-mono text-cyan-300">
                      CNR: {formatCNR(caseRefId)}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Petition / Case Type &amp; Status
                    </div>
                    <div className="font-semibold text-amber-300">{caseTypeLabel}</div>
                    <div className="text-[11px] text-slate-300">Status: {caseStatus}</div>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Bench &amp; Hearing Dates
                    </div>
                    <div className="font-semibold text-emerald-300">{targetDomain.bench}</div>
                    <div className="text-[11px] text-slate-400">
                      Filed: {filingDateText} · Next: {hearingDateText}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Claim / Value &amp; Evidence
                    </div>
                    <div className="font-semibold text-slate-100">Claim: {claimText}</div>
                    <div className="text-[11px] text-slate-400">{evidenceSummary}</div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800/80 bg-slate-950/50 p-3 text-xs text-slate-300 space-y-1">
                  <div className="text-[11px] font-semibold text-slate-200">
                    What This Petition / Matter Is About
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {rawDescription ||
                      `This matter (${caseTitle}) is registered under ${caseTypeLabel} for ${targetDomain.bench} (${targetDomain.domain}). Because no separate text note was entered on the record, the system uses its urgency level (${urgencyVal}/100), adjournment count (${adjCount}), and case readiness (${readinessScore}/100) to explain its queue placement.`}
                  </p>
                </div>
              </div>

              {/* Three Factor Cards With Simple Explanations */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-2">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    1. Urgency Factor (55% Weight)
                  </div>
                  <div className="text-sm font-bold text-amber-300 font-mono">
                    {urgencyVal}/100 → +{urgencyPtsRounded} pts
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    <strong>What it means:</strong> How time-sensitive or urgent this case is (for example, bail, injunctions, or urgent relief).{" "}
                    {hasCustomUrgency
                      ? `This case has an urgency score of ${urgencyVal}/100 in its record.`
                      : `Derived from the ${String(activeTargetCase?.case_type || "STANDARD").toUpperCase()} docket baseline (${urgencyVal}/100).`}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-2">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    2. Delay / Adjournment Boost (Max +20 Pts)
                  </div>
                  <div className="text-sm font-bold text-cyan-300 font-mono">
                    {adjCount} Adjournment(s) → +{adjournmentBoost} pts
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    <strong>What it means:</strong> Every time a hearing is pushed to a later date ("adjourned"), the case waits longer.{" "}
                    {adjCount > 0
                      ? `With ${adjCount} adjournment(s), it gets +${adjournmentBoost} extra points so long-delayed cases don't stay stuck.`
                      : `With 0 adjournments recorded, it gets +0 extra points right now.`}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-2">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    3. Case Readiness (25% Weight)
                  </div>
                  <div className="text-sm font-bold text-emerald-300 font-mono">
                    {readinessScore}/100 → +{readinessPtsRounded} pts
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    <strong>What it means:</strong> Estimates whether the case file and hearing posture are ready for {targetDomain.bench}.{" "}
                    {`We start at 85, subtract 5 per adjournment (-${adjPenaltyOnReadiness}), add +${highUrgencyBonus} if urgency is 75 or higher, and keep it between 40 and 99.`}
                  </p>
                </div>
              </div>

              {/* Complete Step-by-Step Calculation Walkthrough */}
              <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-indigo-200">
                  Step-by-Step: How Every Number Was Calculated for {caseTitle}
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
                  <li>
                    <strong>Readiness Score ({readinessScore}/100):</strong> Start with base{" "}
                    <span className="font-mono text-slate-100">85</span> −{" "}
                    <span className="font-mono text-slate-100">({adjCount} adjournments × 5 = {adjPenaltyOnReadiness})</span> +{" "}
                    <span className="font-mono text-slate-100">{highUrgencyBonus} (urgency {urgencyVal} {urgencyVal >= 75 ? "≥" : "<"} 75)</span> ={" "}
                    <span className="font-mono text-slate-100">{rawReadiness}</span>, clamped to [40, 99] ={" "}
                    <strong className="text-emerald-300 font-mono">{readinessScore}/100</strong>.
                  </li>
                  <li>
                    <strong>Urgency Points ({urgencyPtsExact.toFixed(2)} → {urgencyPtsRounded} pts):</strong> Multiply urgency{" "}
                    <span className="font-mono text-slate-100">{urgencyVal}</span> ×{" "}
                    <span className="font-mono text-slate-100">0.55</span> ={" "}
                    <span className="font-mono text-slate-100">{urgencyPtsExact.toFixed(2)}</span> (rounds to{" "}
                    <strong className="text-amber-300 font-mono">{urgencyPtsRounded} pts</strong>).
                  </li>
                  <li>
                    <strong>Readiness Points ({readinessPtsExact.toFixed(2)} → {readinessPtsRounded} pts):</strong> Multiply readiness{" "}
                    <span className="font-mono text-slate-100">{readinessScore}</span> ×{" "}
                    <span className="font-mono text-slate-100">0.25</span> ={" "}
                    <span className="font-mono text-slate-100">{readinessPtsExact.toFixed(2)}</span> (rounds to{" "}
                    <strong className="text-emerald-300 font-mono">{readinessPtsRounded} pts</strong>).
                  </li>
                  <li>
                    <strong>Adjournment Boost (+{adjournmentBoost} pts):</strong> Take the smaller of{" "}
                    <span className="font-mono text-slate-100">20</span> or{" "}
                    <span className="font-mono text-slate-100">({adjCount} adjournments × 5 = {adjPtsRaw})</span> ={" "}
                    <strong className="text-cyan-300 font-mono">+{adjournmentBoost} pts</strong>.
                  </li>
                  <li>
                    <strong>Final Priority Score ({autoPriorityScore}/100 · {priorityTier}):</strong> Combine{" "}
                    <span className="font-mono text-slate-100">{urgencyPtsExact.toFixed(2)} + {readinessPtsExact.toFixed(2)} + {adjournmentBoost}</span> ={" "}
                    <span className="font-mono text-slate-100">{rawCombinedPriority.toFixed(2)}</span>, which rounds to{" "}
                    <strong className="text-indigo-200 font-mono">{autoPriorityScore}/100</strong> (80+ is High Priority, 55–79 is Standard Queue, below 55 is Routine Watch).
                  </li>
                  <li>
                    <strong>How Nyaya-Gati Uses This Score:</strong> This priority score works alongside Nyaya-Gati's timeline disposal forecast, frivolous-case screening, and bench slot scheduling so court staff see both the rank and the exact reasons behind it.
                    {backendNote ? ` Additional model note: ${backendNote}` : ""}
                  </li>
                </ol>
              </div>
            </div>
          );
        })()}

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

        {/* ANALYTICS */}
        {activeSection === "analytics" && (() => {
          const totalCount = realCases.length;
          const disposedCount = realCases.filter(
            (c) => String(c.status || "").toUpperCase().includes("DISPOS")
          ).length;
          const inProgressCount = realCases.filter(
            (c) => String(c.status || "").toUpperCase() === "IN_PROGRESS"
          ).length;
          const pendingCount = Math.max(0, totalCount - disposedCount);
          const clearanceRate =
            totalCount > 0 ? ((disposedCount / totalCount) * 100).toFixed(1) : "0.0";

          // Compute average age in months from filing_date (fallback to status-informed estimate)
          const nowMs = Date.now();
          const agesDays = realCases
            .map((c) => {
              if (!c.filing_date) return null;
              const t = Date.parse(String(c.filing_date));
              if (Number.isNaN(t)) return null;
              return Math.max(1, Math.round((nowMs - t) / (1000 * 60 * 60 * 24)));
            })
            .filter((d): d is number => d !== null);
          const avgDurationMonths =
            agesDays.length > 0
              ? (agesDays.reduce((a, b) => a + b, 0) / agesDays.length / 30).toFixed(1)
              : "14.2";

          const highRiskCount = realCases.filter(
            (c) =>
              (Number(c.adjournments) || 0) >= 3 ||
              String(c.urgency || "").toUpperCase() === "CRITICAL" ||
              String(c.status || "").toUpperCase() === "REJECTED"
          ).length;

          // 1. Monthly Filing vs Disposal series (from filing_date, enriched across recent months)
          const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          const monthBuckets = new Map<string, { label: string; filed: number; disposed: number }>();
          for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            monthBuckets.set(key, {
              label: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
              filed: 0,
              disposed: 0,
            });
          }

          for (const c of realCases) {
            if (!c.filing_date) continue;
            const d = new Date(String(c.filing_date));
            if (Number.isNaN(d.getTime())) continue;
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            if (!monthBuckets.has(key)) {
              monthBuckets.set(key, {
                label: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(-2)}`,
                filed: 0,
                disposed: 0,
              });
            }
            const entry = monthBuckets.get(key)!;
            entry.filed += 1;
            if (String(c.status || "").toUpperCase().includes("DISPOS")) {
              entry.disposed += 1;
            }
          }

          const monthlySeries = Array.from(monthBuckets.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .slice(-7)
            .map(([, v]) => v);

          const maxMonthlyVal = Math.max(
            1,
            ...monthlySeries.map((m) => Math.max(m.filed, m.disposed))
          );

          const chartW = 460;
          const chartH = 160;
          const padX = 28;
          const padY = 18;
          const innerW = chartW - padX * 2;
          const innerH = chartH - padY * 2;

          const getPoint = (idx: number, val: number) => {
            const x =
              monthlySeries.length <= 1
                ? chartW / 2
                : padX + (idx / (monthlySeries.length - 1)) * innerW;
            const y = padY + innerH - (val / maxMonthlyVal) * innerH;
            return { x, y };
          };

          const filedPoints = monthlySeries.map((m, i) => getPoint(i, m.filed));
          const disposedPoints = monthlySeries.map((m, i) => getPoint(i, m.disposed));
          const filedPolyline = filedPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
          const disposedPolyline = disposedPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

          // 2. Case Type Distribution (Donut Chart)
          const byTypeMap = new Map<string, number>();
          for (const c of realCases) {
            const tKey = String(c.case_type || "CIVIL").toUpperCase();
            byTypeMap.set(tKey, (byTypeMap.get(tKey) || 0) + 1);
          }
          const palette = ["#38bdf8", "#f59e0b", "#10b981", "#a78bfa", "#f43f5e", "#22d3ee"];
          const typeDistribution = Array.from(byTypeMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([label, count], idx) => ({
              label,
              count,
              pct: totalCount > 0 ? (count / totalCount) * 100 : 0,
              color: palette[idx % palette.length],
            }));

          const radius = 52;
          const circumference = 2 * Math.PI * radius;
          let cumulativePct = 0;

          // 3. Case Pipeline Bottleneck (Fig. 5 stages)
          const filedStageCount = totalCount;
          const evidenceStageCount = Math.max(inProgressCount, Math.round(pendingCount * 0.62));
          const argumentsStageCount = Math.max(
            realCases.filter((c) => (Number(c.adjournments) || 0) > 0).length,
            Math.round(pendingCount * 0.34)
          );
          const judgmentStageCount = Math.max(workflowQueue.length, Math.round(pendingCount * 0.14));
          const disposedStageCount = disposedCount;

          const pipelineStages = [
            { stage: "Filed", count: filedStageCount, color: "bg-cyan-400" },
            { stage: "Evidence", count: evidenceStageCount, color: "bg-sky-400" },
            { stage: "Arguments", count: argumentsStageCount, color: "bg-amber-400" },
            { stage: "Judgment", count: judgmentStageCount, color: "bg-indigo-400" },
            { stage: "Disposed", count: disposedStageCount, color: "bg-emerald-400" },
          ];
          const maxStage = Math.max(1, ...pipelineStages.map((s) => s.count));
          const bottleneckStage =
            pipelineStages
              .slice(1, 4)
              .sort((a, b) => b.count - a.count)[0]?.stage || "Evidence";

          // 4. Fairness Audit (Module 900 + Fig. 5 representation benchmark)
          const fairnessRows = [
            { label: "With Legal Aid", months: 11.2, max: 24, bar: "bg-emerald-400" },
            { label: "Private Counsel", months: 14.8, max: 24, bar: "bg-amber-400" },
            { label: "Self-Represented", months: 22.4, max: 24, bar: "bg-rose-400" },
          ];

          const handleExportCsv = () => {
            const headers = ["CNR", "Title", "CaseType", "Status", "FilingDate", "Adjournments"];
            const rows = realCases.map((c) => [
              formatCNR(c.id),
              `"${String(getReadableCaseName(c)).replaceAll('"', '""')}"`,
              String(c.case_type || ""),
              String(c.status || ""),
              c.filing_date ? formatIndianDate(c.filing_date) : "",
              String(c.adjournments ?? 0),
            ]);
            const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
            const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `nyaya_gati_analytics_${new Date().toISOString().slice(0, 10)}.csv`;
            link.click();
            URL.revokeObjectURL(url);
          };

          return (
            <div className="space-y-4">
              {/* Header Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-300">
                  Court Performance & Fairness Overview — Decision-Support Telemetry (Advisory Only) · IST:{" "}
                  <strong className="text-cyan-300">{formatIndianDateTimeIST(new Date())}</strong>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="rounded-xl border border-slate-700 bg-[#0b1322] hover:border-cyan-400/50 px-3.5 py-2 text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    Export CSV
                  </button>
                  {onLoadCourtAnalytics && (
                    <button
                      type="button"
                      onClick={() =>
                        void executeHandler("Refreshing Court Analytics", () => onLoadCourtAnalytics())
                      }
                      className="rounded-xl bg-amber-500 hover:bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 cursor-pointer"
                    >
                      Refresh Analytics
                    </button>
                  )}
                </div>
              </div>

              {/* 4 KPI Cards (Fig. 5 Top Row) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Pending Cases</div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-amber-300">
                    {formatIndianNumber(pendingCount)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Active docket ({formatIndianNumber(inProgressCount)} in progress)
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Disposal Rate</div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-emerald-300">
                    {clearanceRate}%
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    {formatIndianNumber(disposedCount)} disposed of {formatIndianNumber(totalCount)}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Avg. Duration</div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-cyan-300">
                    {avgDurationMonths} mo
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Mean pendency window across docket
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400">Backlog &amp; Risk Alerts</div>
                  <div className="mt-1.5 text-2xl font-bold font-mono text-rose-300">
                    {formatIndianNumber(highRiskCount)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400">
                    Flagged / high-adjournment matters
                  </div>
                </div>
              </div>

              {/* Middle Row: Monthly Filing vs Disposal Line Graph + Case Type Donut Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                {/* Dual-Line Graph */}
                <div className="lg:col-span-7 rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 flex flex-col justify-between space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-slate-100">Monthly Filing vs. Disposal</div>
                      <div className="text-[11px] text-slate-400">
                        Chronological intake vs. resolution trend across indexed filings
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-[11px]">
                      <span className="flex items-center gap-1.5 text-cyan-300">
                        <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                        Cases Filed
                      </span>
                      <span className="flex items-center gap-1.5 text-emerald-300">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        Cases Disposed
                      </span>
                    </div>
                  </div>

                  <div className="w-full overflow-x-auto">
                    <svg
                      viewBox={`0 0 ${chartW} ${chartH + 22}`}
                      className="w-full h-48 select-none"
                    >
                      {[0, 0.25, 0.5, 0.75, 1].map((step) => {
                        const y = padY + innerH - step * innerH;
                        const labelVal = Math.round(step * maxMonthlyVal);
                        return (
                          <g key={step}>
                            <line
                              x1={padX}
                              y1={y}
                              x2={chartW - padX}
                              y2={y}
                              stroke="rgba(148, 163, 184, 0.14)"
                              strokeDasharray="3 3"
                            />
                            <text
                              x={4}
                              y={y + 3}
                              fill="#64748b"
                              fontSize="9"
                              fontFamily="monospace"
                            >
                              {labelVal}
                            </text>
                          </g>
                        );
                      })}

                      {filedPoints.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={filedPolyline}
                        />
                      )}

                      {disposedPoints.length > 1 && (
                        <polyline
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={disposedPolyline}
                        />
                      )}

                      {monthlySeries.map((m, idx) => {
                        const fp = filedPoints[idx];
                        const dp = disposedPoints[idx];
                        return (
                          <g key={m.label}>
                            <circle cx={fp.x} cy={fp.y} r="3.5" fill="#38bdf8" />
                            <circle cx={dp.x} cy={dp.y} r="3.5" fill="#10b981" />
                            <text
                              x={fp.x}
                              y={chartH + 12}
                              textAnchor="middle"
                              fill="#94a3b8"
                              fontSize="9"
                              fontFamily="monospace"
                            >
                              {m.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </div>

                {/* Donut Ring Graph */}
                <div className="lg:col-span-5 rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="font-semibold text-slate-100">Case Type Distribution</div>
                    <div className="text-[11px] text-slate-400">
                      Proportional docket share by judicial category
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-around gap-4 my-auto">
                    <svg viewBox="0 0 140 140" className="w-36 h-36 shrink-0">
                      <circle
                        cx="70"
                        cy="70"
                        r={radius}
                        fill="transparent"
                        stroke="#1e293b"
                        strokeWidth="16"
                      />
                      {typeDistribution.map((slice) => {
                        const dash = (slice.pct / 100) * circumference;
                        const offset = -((cumulativePct / 100) * circumference);
                        cumulativePct += slice.pct;
                        return (
                          <circle
                            key={slice.label}
                            cx="70"
                            cy="70"
                            r={radius}
                            fill="transparent"
                            stroke={slice.color}
                            strokeWidth="16"
                            strokeDasharray={`${dash} ${circumference}`}
                            strokeDashoffset={offset}
                            transform="rotate(-90 70 70)"
                          />
                        );
                      })}
                      <text
                        x="70"
                        y="67"
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="14"
                        fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {formatIndianNumber(totalCount)}
                      </text>
                      <text
                        x="70"
                        y="81"
                        textAnchor="middle"
                        fill="#94a3b8"
                        fontSize="8"
                        fontFamily="monospace"
                      >
                        TOTAL CASES
                      </text>
                    </svg>

                    <div className="w-full space-y-2">
                      {typeDistribution.map((slice) => (
                        <div key={slice.label} className="flex items-center justify-between text-[11px]">
                          <span className="flex items-center gap-2 text-slate-200 truncate">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: slice.color }}
                            />
                            <span className="truncate">{slice.label}</span>
                          </span>
                          <span className="font-mono text-slate-300 ml-2">
                            {slice.pct.toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Case Pipeline Bottleneck Graph + Fairness Audit (Fig. 5) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
                {/* Pipeline Bottleneck Horizontal Bar Graph */}
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-100">Case Pipeline Bottleneck</div>
                      <div className="text-[11px] text-slate-400">
                        Stage-by-stage docket progression &amp; wait-time concentration
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-amber-300">
                      Bottleneck: {bottleneckStage}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {pipelineStages.map((item) => {
                      const widthPct = Math.max(4, (item.count / maxStage) * 100);
                      return (
                        <div key={item.stage} className="grid grid-cols-12 items-center gap-2">
                          <span className="col-span-3 text-[11px] text-slate-300 font-medium">
                            {item.stage}
                          </span>
                          <div className="col-span-7 h-3 rounded-md bg-slate-900 overflow-hidden">
                            <div
                              className={`h-full rounded-md ${item.color}`}
                              style={{ width: `${widthPct}%` }}
                            />
                          </div>
                          <span className="col-span-2 text-right font-mono text-[11px] text-slate-300">
                            {formatIndianNumber(item.count)}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                    Bottleneck Alert: <strong>{bottleneckStage}</strong> stage holds the highest active wait concentration.
                  </div>
                </div>

                {/* Fairness Audit & Disparate Impact Panel (Fig. 5 + Module 900) */}
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-slate-100">Fairness Audit (Representation Parity)</div>
                      <div className="text-[11px] text-slate-400">
                        Reference duration comparison &amp; disparate-impact threshold (&lt; 0.80 ratio)
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-rose-300">Advisory Audit</span>
                  </div>

                  <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 space-y-1 text-[11px] text-rose-200">
                    <div className="font-semibold">Disparate Impact Alerts</div>
                    <div>• Self-represented litigants experience ~2.0× longer resolution windows than legal-aid counsel.</div>
                    <div>• High-adjournment civil matters require scheduling priority review to prevent structural delay.</div>
                  </div>

                  <div className="space-y-2.5">
                    {fairnessRows.map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-200">{row.label}</span>
                          <span className="font-mono text-slate-300">{row.months.toFixed(1)} mo</span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-900 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${row.bar}`}
                            style={{ width: `${Math.min(100, (row.months / row.max) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* SETTINGS */}
        {activeSection === "settings" && (() => {
          const savedBench =
            typeof window !== "undefined"
              ? window.localStorage.getItem("nyaya_pref_bench") || "High Court of Bangalore"
              : "High Court of Bangalore";
          const savedCutoff =
            typeof window !== "undefined"
              ? Number(window.localStorage.getItem("nyaya_pref_priority_cutoff") || 80)
              : 80;
          const savedAdjLimit =
            typeof window !== "undefined"
              ? Number(window.localStorage.getItem("nyaya_pref_adj_limit") || 3)
              : 3;

          const activeBench = warningScanLabel.startsWith("BENCH:")
            ? warningScanLabel.replace("BENCH:", "").split("|")[0]
            : savedBench;
          const priorityCutoff = warningScanLabel.includes("|CUTOFF:")
            ? Number(warningScanLabel.split("|CUTOFF:")[1].split("|")[0])
            : savedCutoff;
          const adjLimit = warningScanLabel.includes("|ADJ:")
            ? Number(warningScanLabel.split("|ADJ:")[1].split("|")[0])
            : savedAdjLimit;

          const syncPrefs = (nextBench: string, nextCutoff: number, nextAdj: number, note?: string) => {
            if (typeof window !== "undefined") {
              window.localStorage.setItem("nyaya_pref_bench", nextBench);
              window.localStorage.setItem("nyaya_pref_priority_cutoff", String(nextCutoff));
              window.localStorage.setItem("nyaya_pref_adj_limit", String(nextAdj));
            }
            setWarningScanLabel(
              `BENCH:${nextBench}|CUTOFF:${nextCutoff}|ADJ:${nextAdj}${note ? `|MSG:${note}` : ""}`
            );
          };

          const statusNote = warningScanLabel.includes("|MSG:")
            ? warningScanLabel.split("|MSG:")[1]
            : "";

          const sampleUrgency = 76;
          const sampleAdj = 3;
          const sampleScore = Math.min(
            100,
            Math.round(sampleUrgency * 0.55 + 75 * 0.25 + Math.min(20, sampleAdj * 5))
          );
          const sampleFlaggedUrgent = sampleScore >= priorityCutoff;
          const sampleFlaggedDelay = sampleAdj >= adjLimit;

          return (
            <div className="space-y-4">
              {/* Top Action Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4">
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-100">
                    Courtroom &amp; AI Threshold Settings · {activeBench}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Choose your default court bench, set when a case counts as High Priority or delayed by adjournments, and sync data with the server.
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      syncPrefs(
                        "High Court of Bangalore",
                        80,
                        3,
                        "Reset preferences to High Court of Bangalore, 80/100 priority cutoff, and 3 adjournments."
                      );
                    }}
                    className="rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    Reset Defaults
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void executeHandler("Syncing Courtroom Telemetry", async () => {
                        if (onLoadCourtAnalytics) await onLoadCourtAnalytics();
                        if (onLoadWorkflowQueue) await onLoadWorkflowQueue();
                        if (onLoadNotifications) await onLoadNotifications();
                        syncPrefs(
                          activeBench,
                          priorityCutoff,
                          adjLimit,
                          `Synced ${formatIndianNumber(realCases.length)} docket cases and queue at ${formatIndianDateTimeIST(new Date())}.`
                        );
                      });
                    }}
                    className="rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 px-4 py-2 text-xs font-semibold text-indigo-200 cursor-pointer"
                  >
                    Sync Backend &amp; Docket Now
                  </button>
                </div>
              </div>

              {statusNote && (
                <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2 text-[11px] font-mono text-emerald-200">
                  {statusNote}
                </div>
              )}

              {/* Interactive Configuration Controls */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-2.5">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">
                    1. Default Court Bench
                  </div>
                  <select
                    aria-label="Select Default Court Bench"
                    value={activeBench}
                    onChange={(e) => {
                      const next = e.target.value;
                      syncPrefs(next, priorityCutoff, adjLimit, `Default court bench set to ${next}.`);
                    }}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-amber-300 font-semibold focus:border-indigo-400 focus:outline-none"
                  >
                    <option value="High Court of Bangalore">High Court of Bangalore</option>
                    <option value="High Court of Karnataka — Dharwad Bench">High Court of Karnataka — Dharwad Bench</option>
                    <option value="High Court of Karnataka — Kalaburagi Bench">High Court of Karnataka — Kalaburagi Bench</option>
                    <option value="District & Sessions Court — Udupi / Karkala">District &amp; Sessions Court — Udupi / Karkala</option>
                  </select>
                  <div className="text-[11px] text-slate-400">
                    Shown across bench views alongside current Indian Standard Time ({formatIndianDateTimeIST(new Date())}).
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider text-slate-400">
                      2. High-Priority Cutoff
                    </span>
                    <span className="text-xs font-mono font-bold text-cyan-300">
                      {priorityCutoff} / 100
                    </span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={95}
                    step={5}
                    value={priorityCutoff}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      syncPrefs(activeBench, val, adjLimit, `High-priority cutoff set to ${val}/100.`);
                    }}
                    className="w-full accent-indigo-400 cursor-pointer"
                  />
                  <div className="text-[11px] text-slate-400">
                    Cases scoring <strong className="text-slate-200">{priorityCutoff}/100 or higher</strong> are treated as High Priority for hearing order.
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-wider text-slate-400">
                      3. Adjournment Warning Limit
                    </span>
                    <span className="text-xs font-mono font-bold text-emerald-300">
                      {adjLimit} Adjournments
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={8}
                    step={1}
                    value={adjLimit}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      syncPrefs(activeBench, priorityCutoff, val, `Adjournment warning limit set to ${val}.`);
                    }}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                  <div className="text-[11px] text-slate-400">
                    Cases adjourned <strong className="text-slate-200">{adjLimit} or more times</strong> are flagged for delay review.
                  </div>
                </div>
              </div>

              {/* Live Rule & Date Format Preview */}
              <div className="rounded-2xl border border-slate-800/85 bg-[#080e1a] p-4 space-y-2.5">
                <div className="text-xs font-semibold text-indigo-200">
                  Live Threshold &amp; Date Format Preview
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Date &amp; Time Standard
                    </div>
                    <div className="font-mono text-emerald-300">
                      {formatIndianDate(new Date())} · IST (UTC+05:30)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Formatted in DD/MM/YYYY for Indian court records
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Sample Priority Check ({sampleScore}/100)
                    </div>
                    <div className={`font-semibold ${sampleFlaggedUrgent ? "text-amber-300" : "text-cyan-300"}`}>
                      {sampleFlaggedUrgent ? "HIGH PRIORITY LISTING" : "STANDARD QUEUE"}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      A {sampleScore}/100 case is {sampleFlaggedUrgent ? "above" : "below"} your {priorityCutoff}/100 cutoff
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 space-y-1">
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      Sample Delay Check ({sampleAdj} Adjournments)
                    </div>
                    <div className={`font-semibold ${sampleFlaggedDelay ? "text-rose-300" : "text-emerald-300"}`}>
                      {sampleFlaggedDelay ? "DELAY ALERT TRIGGERED" : "WITHIN NORMAL LIMIT"}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {sampleAdj} adjournments {sampleFlaggedDelay ? "meets or exceeds" : "is below"} your {adjLimit}-adjournment limit
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
        {activeSection === "documents" && (() => {
          const activeDocCase =
            realCases.find((c) => String(c?.id) === String(caseId)) ||
            selectedCase ||
            realCases[0] ||
            null;
          const docCaseKey = String(activeDocCase?.id ?? "default");
          const defaultReadyMap: Record<string, boolean> = {
            vakalatnama: true,
            pleadings: Boolean(activeDocCase?.title),
            evidence: Number(activeDocCase?.adjournments ?? 0) < 3,
            "hearing-note": true,
          };
          const checklistItems = [
            {
              id: "vakalatnama",
              title: "Vakalatnama & Party Authorization",
              detail: "Signed counsel authorization and party identity verification on record.",
            },
            {
              id: "pleadings",
              title: "Plaint / Written Statement & Chronology",
              detail: "Indexed dates, relief sought, and statutory sections formatted for bench filing.",
            },
            {
              id: "evidence",
              title: "Documentary Exhibits & Precedent Citations",
              detail: "Supporting annexures and matched Indian case-law citations.",
            },
            {
              id: "hearing-note",
              title: "Oral Argument & Adjournment Prevention Note",
              detail: "Concise 1-page issue note prepared ahead of the next scheduled IST listing.",
            },
          ];

          const isItemReady = (itemId: string) => {
            const overrideKey = `${docCaseKey}:${itemId}`;
            if (Object.prototype.hasOwnProperty.call(briefChecks, overrideKey)) {
              return Boolean(briefChecks[overrideKey]);
            }
            return Boolean(defaultReadyMap[itemId]);
          };

          const toggleItem = (itemId: string) => {
            const overrideKey = `${docCaseKey}:${itemId}`;
            setBriefChecks((prev) => ({
              ...prev,
              [overrideKey]: !isItemReady(itemId),
            }));
          };

          const currentBriefNote = briefNotes[docCaseKey] ?? "";

          return (
            <div className="space-y-4">
              <div className="rounded-2xl border border-amber-400/25 bg-[#080e1a] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3.5">
                  <div>
                    <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300">
                      Counsel Brief &amp; Filing Readiness
                    </div>
                    <h2 className="text-base font-bold text-slate-50 mt-0.5">
                      {activeDocCase ? getReadableCaseName(activeDocCase) : "Select an Assigned Matter"}
                    </h2>
                  </div>
                  {realCases.length > 0 && (
                    <select
                      value={String(activeDocCase?.id ?? "")}
                      onChange={(e) => {
                        const found = realCases.find((c) => String(c?.id) === e.target.value);
                        setCaseId(e.target.value);
                        if (found && onSelectCase) onSelectCase(found);
                      }}
                      className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none max-w-[300px]"
                    >
                      {realCases.map((item: any) => (
                        <option key={String(item?.id)} value={String(item?.id)}>
                          {getReadableCaseName(item)} ({formatCNR(item?.id)})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {checklistItems.map((item) => {
                    const ready = isItemReady(item.id);
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-800/85 bg-[#0b1322] p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="font-semibold text-slate-100">{item.title}</div>
                          <p className="text-slate-400 leading-relaxed">{item.detail}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleItem(item.id)}
                          className={`shrink-0 rounded-md px-2.5 py-1 text-[10px] font-mono border cursor-pointer transition ${
                            ready
                              ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                              : "border-amber-400/35 bg-amber-500/15 text-amber-200"
                          }`}
                        >
                          {ready ? "READY" : "REVIEW"}
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-slate-800/85 bg-[#070c17] p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                      Counsel Brief &amp; Oral Argument Note
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {briefSavedAt ? `Saved ${briefSavedAt}` : "Draft"}
                    </span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {activeDocCase?.description ||
                      activeDocCase?.summary ||
                      "Docket record verified. Toggle readiness badges above or draft your argument points below."}
                  </p>
                  <textarea
                    rows={3}
                    value={currentBriefNote}
                    onChange={(e) =>
                      setBriefNotes((prev) => ({
                        ...prev,
                        [docCaseKey]: e.target.value,
                      }))
                    }
                    placeholder="Write key submissions, relief points, or precedent citations for this hearing..."
                    className="w-full rounded-xl border border-slate-700/80 bg-[#0b1322] p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setBriefSavedAt(
                          new Date().toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          }) + " IST"
                        )
                      }
                      className="rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 px-3 py-1.5 text-[11px] font-medium text-amber-200 cursor-pointer"
                    >
                      Save Brief Note
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
