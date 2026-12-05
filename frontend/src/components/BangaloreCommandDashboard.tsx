"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  formatCNR,
  formatIndianDate,
  formatIndianDateTimeIST,
  formatIndianNumber,
  formatINR,
  getReadableCaseName,
  mapCourtDomainLabel,
} from "@/lib/indianFormat";

interface DashboardRecord {
  [key: string]: unknown;
  id?: string | number | null;
  status?: string | null;
  case_type?: string | null;
  case_title?: string | null;
  title?: string | null;
  petition_title?: string | null;
  subject?: string | null;
  petitioner?: string | null;
  respondent?: string | null;
  priority_score?: number | string | null;
  adjournments?: number | string | null;
  predicted_remaining_days?: number | string | null;
  predicted_remaining_duration_days?: number | string | null;
  confidence_interval_lower_days?: number | string | null;
  confidence_interval_upper_days?: number | string | null;
  case_id?: string | number | null;
  score?: number | string | null;
  claim_amount?: number | string | null;
  next_hearing_date?: string | Date | null;
  hearing_date?: string | Date | null;
  scheduled_start?: string | Date | null;
  estimated_disposal_date?: string | Date | null;
  created_at?: string | Date | null;
  summary?: string | null;
  insight?: string | null;
  filename?: string | null;
  document_type?: string | null;
}

interface BangaloreCommandDashboardProps {
  role: string | null;
  username?: string;
  cases: DashboardRecord[];
  petitions: DashboardRecord[];
  workflowQueue: DashboardRecord[];
  roleDashboard?: {
    overview?: DashboardRecord;
    cases?: DashboardRecord[];
    upcoming_hearings?: DashboardRecord[];
  } | null;
  caseDocuments?: DashboardRecord[];
  notifications?: DashboardRecord[];
  unreadNotifications?: number;
  judgeAnalytics?: DashboardRecord | null;
  earlyWarning?: DashboardRecord | null;
  fairnessResult?: DashboardRecord | null;
  timelineResult?: DashboardRecord | null;
  scheduleResult?: DashboardRecord | null;
  explanationResult?: DashboardRecord | null;
  onSelectCase?: (c: DashboardRecord) => void;
  onNavigateSection?: (section: string) => void;
  onLoadCaseDetails?: (caseId: string) => Promise<void> | void;
  onLoadCaseDocuments?: (caseId: string) => Promise<void> | void;
  onUploadCaseDocument?: (caseId: string, file: File) => Promise<void>;
  onLoadWorkflowQueue?: () => Promise<void> | void;
  onLoadCourtAnalytics?: () => Promise<void> | void;
  onLoadEarlyWarning?: (caseId: string) => Promise<void> | void;
  onRunFairnessAudit?: () => Promise<void> | void;
  onPredictTimeline?: (caseId: string) => Promise<void> | void;
  onProposeSchedule?: (caseId: string) => Promise<void> | void;
  onCalculateExplanation?: (caseId: string) => Promise<void> | void;
  onLoadNotifications?: () => Promise<void> | void;
  onOpenFullDesk?: () => void;
  onLogout?: () => void;
}

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "⌂" },
  { id: "intelligence", label: "Case Intelligence", icon: "◫" },
  { id: "analytics", label: "Analytics", icon: "◔" },
  { id: "prioritization", label: "Prioritization", icon: "⇄" },
  { id: "timeline", label: "Timeline", icon: "◷" },
  { id: "scheduling", label: "Scheduling", icon: "▦" },
  { id: "warnings", label: "Early Warnings", icon: "⚠" },
  { id: "fairness", label: "Fairness Analysis", icon: "◎" },
  { id: "explain", label: "Explain AI", icon: "✦" },
  { id: "notifications", label: "Notifications", icon: "🔔" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

// Role-based allowed navigation tabs & capabilities for Nyaya-Gati
const ROLE_ALLOWED_TABS: Record<string, string[]> = {
  lawyer: [
    "dashboard",
    "intelligence",
    "timeline",
    "scheduling",
    "explain",
    "documents",
  ],
  litigant: [
    "dashboard",
    "timeline",
    "case-status",
    "hearings",
  ],
};

const ROLE_PORTAL_META: Record<
  string,
  { badge: string; title: string; subtitle: string; allowedHint: string }
> = {
  lawyer: {
    badge: "ADVOCATE / COUNSEL WORKSPACE",
    title: "Counsel & Cause-List Portal",
    subtitle: "Focused on assigned cases, hearing dates, timeline estimates, and filing/brief prep.",
    allowedHint: "Limited to Counsel Case & Hearing options",
  },
  litigant: {
    badge: "LITIGANT CASE TRACKER",
    title: "Litigant Case & Hearing Portal",
    subtitle: "Simplified view of your case status, upcoming hearing schedule, and expected disposal timeline.",
    allowedHint: "Limited to Case Status, Hearings & Timeline",
  },
};

export default function BangaloreCommandDashboard({
  role,
  username,
  cases,
  petitions,
  workflowQueue,
  roleDashboard,
  caseDocuments = [],
  notifications = [],
  unreadNotifications = 3,
  judgeAnalytics,
  earlyWarning,
  fairnessResult,
  timelineResult,
  scheduleResult,
  explanationResult,
  onSelectCase,
  onLoadCaseDetails,
  onLoadCaseDocuments,
  onUploadCaseDocument,
  onLoadWorkflowQueue,
  onLoadCourtAnalytics,
  onLoadEarlyWarning,
  onRunFairnessAudit,
  onPredictTimeline,
  onProposeSchedule,
  onCalculateExplanation,
  onLoadNotifications,
  onOpenFullDesk,
  onLogout,
}: BangaloreCommandDashboardProps) {
  const router = useRouter();
  const rawRole = String(role || "").trim().toLowerCase();
  const normalizedRole =
    rawRole.includes("lawyer") || rawRole.includes("advocate") || rawRole.includes("counsel")
      ? "lawyer"
      : rawRole.includes("litigant") || rawRole.includes("petitioner") || rawRole.includes("respondent")
        ? "litigant"
        : rawRole;
  const isCommandRole = ["judge", "admin", "clerk", "registrar"].includes(normalizedRole);
  const rolePortalMeta = ROLE_PORTAL_META[normalizedRole] ?? null;

  const visibleNavItems = useMemo(() => {
    if (isCommandRole) return NAV_ITEMS;
    const allowedTabsForRole = ROLE_ALLOWED_TABS[normalizedRole] ?? [];
    return NAV_ITEMS.filter((item) => allowedTabsForRole.includes(item.id));
  }, [isCommandRole, normalizedRole]);

  const [activeNav, setActiveNav] = useState<string>("dashboard");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [benchFilter, setBenchFilter] = useState<string>("Bangalore High Court");
  const [workloadRange, setWorkloadRange] = useState<"6 Months" | "1 Year">("6 Months");
  const [trendRange, setTrendRange] = useState<"1 Year" | "6 Months">("1 Year");
  const [selectedNodeKey, setSelectedNodeKey] = useState<string>("center");
  const [selectedCaseId, setSelectedCaseId] = useState<string>("");
  const [busyAction, setBusyAction] = useState<string>("");
  const [documentFile, setDocumentFile] = useState<File | null>(null);
  const [documentBusy, setDocumentBusy] = useState(false);
  const [documentStatus, setDocumentStatus] = useState("");
  const [statusNote, setStatusNote] = useState<string>("");
  const [graphScale, setGraphScale] = useState<number>(1);
  const [imgMissing, setImgMissing] = useState<Record<string, boolean>>({});
  const searchInputRef = useRef<HTMLInputElement>(null);

  const markImgMissing = (key: string) =>
    setImgMissing((prev) => (prev[key] ? prev : { ...prev, [key]: true }));

  useEffect(() => {
    const handleSearchShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleSearchShortcut);
    return () => window.removeEventListener("keydown", handleSearchShortcut);
  }, []);

  const realCases = useMemo(
    () => (Array.isArray(cases) ? cases : []),
    [cases]
  );
  const hasRealCases = realCases.length > 0;

  const activeCaseId =
    selectedCaseId || (realCases[0]?.id != null ? String(realCases[0].id) : "1");

  const totalCasesCount = hasRealCases ? realCases.length : 5653;
  const disposedCount = useMemo(() => {
    if (!hasRealCases) return 4369;
    return realCases.filter((c) =>
      String(c.status || "").toLowerCase().includes("dispos")
    ).length;
  }, [realCases, hasRealCases]);

  const pendingCount = useMemo(() => {
    if (!hasRealCases) return 1284;
    return Math.max(0, totalCasesCount - disposedCount);
  }, [hasRealCases, totalCasesCount, disposedCount]);

  const highRiskCount = useMemo(() => {
    if (!hasRealCases) return 73;
    return realCases.filter(
      (c) =>
        Number(c.priority_score || 0) >= 0.75 ||
        Number(c.adjournments || 0) >= 3 ||
        String(c.status || "").toLowerCase().includes("urgent")
    ).length;
  }, [realCases, hasRealCases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return realCases;
    return realCases.filter((c) => {
      const name = getReadableCaseName(c, "").toLowerCase();
      const cnr = formatCNR(c.id).toLowerCase();
      const type = String(c.case_type || "").toLowerCase();
      return name.includes(q) || cnr.includes(q) || type.includes(q);
    });
  }, [realCases, searchQuery]);

  const focusCase =
    realCases.find((c) => String(c.id) === String(activeCaseId)) ||
    filteredCases[0] ||
    realCases[0] ||
    null;
  const focusCnr = focusCase ? formatCNR(focusCase.id) : "BHC-2024-19872";
  const focusPetitioner = focusCase?.petitioner || "State of Karnataka";
  const focusRespondent = focusCase?.respondent || "Ramesh Kumar";
  const focusCategory = focusCase
    ? mapCourtDomainLabel(focusCase.case_type).domain
    : "Criminal";

  const categoryDistribution = useMemo(() => {
    if (!hasRealCases) {
      return [
        { label: "Criminal", pct: 28.4, color: "from-amber-400 to-yellow-500" },
        { label: "Civil", pct: 26.2, color: "from-cyan-400 to-sky-500" },
        { label: "Writ Petitions", pct: 24.7, color: "from-violet-400 to-purple-500" },
        { label: "Service Matters", pct: 20.7, color: "from-emerald-400 to-teal-500" },
      ];
    }
    const buckets: Record<string, number> = {
      Criminal: 0,
      Civil: 0,
      "Writ Petitions": 0,
      "Service Matters": 0,
    };
    for (const c of realCases) {
      const t = String(c.case_type || "").toUpperCase();
      if (t.includes("CRIM") || t.includes("BAIL")) buckets["Criminal"] += 1;
      else if (t.includes("WRIT") || t.includes("CONST")) buckets["Writ Petitions"] += 1;
      else if (t.includes("SERVICE") || t.includes("LABOUR")) buckets["Service Matters"] += 1;
      else buckets["Civil"] += 1;
    }
    const denom = Math.max(1, realCases.length);
    return Object.entries(buckets).map(([label, count], idx) => {
      const colors = [
        "from-amber-400 to-yellow-500",
        "from-cyan-400 to-sky-500",
        "from-violet-400 to-purple-500",
        "from-emerald-400 to-teal-500",
      ];
      return {
        label,
        pct: Number(((count / denom) * 100).toFixed(1)),
        color: colors[idx % colors.length],
      };
    });
  }, [realCases, hasRealCases]);

  const workloadBars = useMemo(() => {
    if (workloadRange === "1 Year") {
      return [
        { m: "Jan", p: 36, d: 52 },
        { m: "Mar", p: 40, d: 58 },
        { m: "May", p: 44, d: 63 },
        { m: "Jul", p: 38, d: 68 },
        { m: "Sep", p: 42, d: 74 },
        { m: "Nov", p: 35, d: 80 },
      ];
    }
    return [
      { m: "Jun", p: 38, d: 55 },
      { m: "Jul", p: 42, d: 60 },
      { m: "Aug", p: 46, d: 64 },
      { m: "Sep", p: 40, d: 70 },
      { m: "Oct", p: 43, d: 74 },
      { m: "Nov", p: 36, d: 82 },
    ];
  }, [workloadRange]);

  async function runAction(label: string, fn?: () => Promise<void> | void) {
    setBusyAction(label);
    setStatusNote("");
    try {
      if (fn) await fn();
      setStatusNote(`${label} completed at ${formatIndianDateTimeIST(new Date())}.`);
    } catch (err: unknown) {
      setStatusNote(
        err instanceof Error ? err.message : `${label} encountered an issue.`
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleNavClick(id: string) {
    setActiveNav(id);
    setStatusNote("");
    const targetSection = id;
    if (targetSection !== "dashboard") {
      router.push(`/command/${targetSection}`);
      return;
    }
// Stay inside BangaloreCommandDashboard and render dedicated sub-page

    if (id === "prioritization" && onLoadWorkflowQueue) {
      await runAction("Loading Cause List Priority Queue", () => onLoadWorkflowQueue());
    } else if (id === "analytics" && onLoadCourtAnalytics) {
      await runAction("Refreshing Court Analytics & Courtrooms", () => onLoadCourtAnalytics());
    } else if (id === "warnings" && onLoadEarlyWarning) {
      await runAction(`Checking Early Warning for Case #${activeCaseId}`, () =>
        onLoadEarlyWarning(activeCaseId)
      );
    } else if (id === "fairness" && onRunFairnessAudit) {
      await runAction("Running Judicial Fairness Audit", () => onRunFairnessAudit());
    } else if (id === "timeline" && onPredictTimeline) {
      await runAction(`Predicting Timeline for Case #${activeCaseId}`, () =>
        onPredictTimeline(activeCaseId)
      );
    } else if (id === "scheduling" && onProposeSchedule) {
      await runAction(`Proposing Hearing Schedule for Case #${activeCaseId}`, () =>
        onProposeSchedule(activeCaseId)
      );
    } else if (id === "explain" && onCalculateExplanation) {
      await runAction(`Generating AI Explanation for Case #${activeCaseId}`, () =>
        onCalculateExplanation(activeCaseId)
      );
    } else if (id === "notifications" && onLoadNotifications) {
      await runAction("Syncing Judicial Notifications", () => onLoadNotifications());
    } else if (id === "intelligence" && onLoadCaseDetails && focusCase?.id != null) {
      await runAction(`Loading Dossier for ${formatCNR(focusCase.id)}`, () =>
        onLoadCaseDetails(String(focusCase.id))
      );
    }
  }

  const displayName = username === "admin" || !username ? "Surakshith" : username;
  const displayRole = role === "ADMIN" || !role ? "Judge" : role;
  const initials =
    displayName
      .split(/[\s._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "SK";

  if (rolePortalMeta) {
    const dashboardCasesById = new Map(
      (roleDashboard?.cases ?? []).map((item) => [
        String(item.case_id ?? item.id ?? ""),
        item,
      ]),
    );
    const portalCases = realCases.length
      ? realCases.map((item) => ({
          ...item,
          ...dashboardCasesById.get(String(item.id ?? "")),
        }))
      : roleDashboard?.cases ?? [];
    const portalHearings = roleDashboard?.upcoming_hearings ?? [];
    const portalNavItems =
      normalizedRole === "lawyer"
        ? [
            { id: "dashboard", label: "Assigned Cases" },
            { id: "intelligence", label: "Case Intelligence" },
            { id: "timeline", label: "Timeline" },
            { id: "scheduling", label: "Hearing Schedule" },
            { id: "explain", label: "Explain AI" },
            { id: "documents", label: "Documents & Brief Prep" },
          ]
        : [
            { id: "dashboard", label: "My Cases" },
            { id: "case-status", label: "Case Status" },
            { id: "hearings", label: "Upcoming Hearings" },
            { id: "timeline", label: "Timeline" },
          ];

    return (
      <div className="min-h-screen w-full bg-[#04070e] text-slate-100 flex">
        <aside className="w-60 shrink-0 border-r border-slate-800 bg-[#060912] p-4">
          <div className="mb-6">
            <div className="text-lg font-bold text-amber-100">Nyaya-Gati</div>
            <div className="mt-1 text-[10px] uppercase tracking-wider text-amber-300">
              {rolePortalMeta.badge}
            </div>
          </div>
          <nav className="space-y-1">
            {portalNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (["intelligence", "timeline", "explain"].includes(item.id)) {
                    router.push(`/command/${item.id}`);
                  } else {
                    setActiveNav(item.id);
                  }
                }}
                className={`w-full rounded-lg px-3 py-2 text-left text-xs ${
                  activeNav === item.id
                    ? "border border-amber-400/40 bg-amber-500/15 text-amber-200"
                    : "text-slate-300 hover:bg-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => onLogout?.()}
            className="mt-8 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300"
          >
            Sign out
          </button>
        </aside>

        <main className="min-w-0 flex-1 p-5 sm:p-8">
          <header className="mb-6 rounded-xl border border-amber-400/25 bg-[#0a1324] p-4">
            <div className="text-xs font-semibold text-amber-300">{rolePortalMeta.title}</div>
            <p className="mt-1 text-xs text-slate-400">{rolePortalMeta.subtitle}</p>
            <div className="mt-3 text-xs text-slate-300">
              Signed in as {username || "User"} · {role}
            </div>
          </header>

          {(activeNav === "dashboard" || activeNav === "case-status") && (
            <section>
              <h1 className="mb-3 text-lg font-semibold">
                {normalizedRole === "lawyer" ? "Assigned cases" : "Your cases"}
              </h1>
              <p className="mb-3 text-xs text-slate-400">
                {portalCases.length} tracked cases · {portalHearings.length} upcoming hearings
              </p>
              {portalCases.length === 0 ? (
                <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">
                  No cases are currently assigned to this account.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {portalCases.map((item, index) => {
                    const id = String(item.case_id ?? item.id ?? "");
                    const hearing = portalHearings.find(
                      (entry) => String(entry.case_id ?? "") === id,
                    );
                    return (
                      <article
                        key={id || index}
                        className="rounded-xl border border-slate-800 bg-[#0a111f] p-4"
                      >
                        <div className="text-xs text-cyan-300">
                          {item.case_number != null
                            ? String(item.case_number)
                            : formatCNR(id)}
                        </div>
                        <h2 className="mt-1 font-semibold">
                          {getReadableCaseName(item, "Case details")}
                        </h2>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-400">
                          <span>Status: {String(item.status ?? item.final_priority ?? "Pending")}</span>
                          <span>
                            Next hearing: {hearing
                              ? formatIndianDate(hearing.hearing_date)
                              : formatIndianDate(item.next_hearing_date)}
                          </span>
                          {normalizedRole === "lawyer" && item.risk_level != null && (
                            <span>Delay signal: {String(item.risk_level)}</span>
                          )}
                          {item.estimated_disposal_date != null && (
                            <span>
                              Estimated disposal: {formatIndianDate(item.estimated_disposal_date)}
                            </span>
                          )}
                          {(item.predicted_remaining_days != null ||
                            item.predicted_remaining_duration_days != null) && (
                            <span>
                              Estimated remaining: {String(
                                item.predicted_remaining_days ??
                                  item.predicted_remaining_duration_days,
                              )} days
                            </span>
                          )}
                          {(item.confidence_interval_lower_days != null ||
                            item.confidence_interval_upper_days != null) && (
                            <span>
                              Estimate range: {String(item.confidence_interval_lower_days ?? "—")}–
                              {String(item.confidence_interval_upper_days ?? "—")} days
                            </span>
                          )}
                        </div>
                        {normalizedRole === "lawyer" && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCaseId(id);
                              setActiveNav("documents");
                              if (id) void onLoadCaseDocuments?.(id);
                            }}
                            className="mt-3 rounded-lg border border-amber-400/40 px-3 py-1.5 text-xs text-amber-200"
                          >
                            Prepare documents
                          </button>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {(activeNav === "hearings" || activeNav === "scheduling") && (
            <section>
              <h1 className="mb-3 text-lg font-semibold">Upcoming hearings</h1>
              {portalHearings.length === 0 ? (
                <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">
                  No upcoming hearings are listed for your cases.
                </p>
              ) : (
                <div className="space-y-2">
                  {portalHearings.map((hearing, index) => (
                    <article
                      key={String(hearing.hearing_id ?? hearing.id ?? index)}
                      className="rounded-lg border border-slate-800 bg-[#0a111f] p-3 text-sm"
                    >
                      <div className="font-medium">
                        {hearing.case_number != null ? String(hearing.case_number) : "Case"}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {formatIndianDate(hearing.hearing_date)}
                        {hearing.scheduled_start
                          ? ` · ${formatIndianDateTimeIST(hearing.scheduled_start)}`
                          : ""}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeNav === "documents" && normalizedRole === "lawyer" && (
            <section>
              <h1 className="mb-3 text-lg font-semibold">Documents & brief preparation</h1>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  aria-label="Choose a case document"
                  onChange={(event) =>
                    setDocumentFile(event.target.files?.[0] ?? null)
                  }
                  className="max-w-full text-xs text-slate-300"
                />
                <button
                  type="button"
                  disabled={!selectedCaseId || !documentFile || documentBusy}
                  onClick={async () => {
                    if (!selectedCaseId || !documentFile || !onUploadCaseDocument) {
                      setDocumentStatus("Choose an assigned case and a file first.");
                      return;
                    }
                    setDocumentBusy(true);
                    setDocumentStatus("");
                    try {
                      await onUploadCaseDocument(selectedCaseId, documentFile);
                      setDocumentFile(null);
                      setDocumentStatus("Document uploaded.");
                    } catch (error: unknown) {
                      setDocumentStatus(
                        error instanceof Error ? error.message : "Document upload failed.",
                      );
                    } finally {
                      setDocumentBusy(false);
                    }
                  }}
                  className="rounded-lg border border-amber-400/40 px-3 py-1.5 text-xs text-amber-200 disabled:opacity-50"
                >
                  {documentBusy ? "Uploading..." : "Upload to selected case"}
                </button>
                {documentStatus && (
                  <span role="status" className="text-xs text-slate-300">
                    {documentStatus}
                  </span>
                )}
              </div>
              {caseDocuments.length === 0 ? (
                <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">
                  Select an assigned case and choose “Prepare documents” to view its documents.
                </p>
              ) : (
                <ul className="space-y-2">
                  {caseDocuments.map((document, index) => (
                    <li
                      key={String(document.id ?? index)}
                      className="rounded-lg border border-slate-800 bg-[#0a111f] p-3 text-sm"
                    >
                      {String(document.filename ?? document.document_type ?? "Case document")}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </main>
      </div>
    );
  }

  if (!isCommandRole) {
    return (
      <main className="min-h-screen bg-[#04070e] p-8 text-slate-100">
        <p role="alert">This account does not have access to a portal.</p>
        <button type="button" onClick={() => onLogout?.()} className="mt-4 underline">
          Sign out
        </button>
      </main>
    );
  }

  return (
    <div className="command-dashboard min-h-screen w-full text-slate-100 flex">
      {/* Left Navigation Sidebar */}
      <aside className="command-sidebar w-60 shrink-0 border-r border-slate-800/75 bg-[#060912]/95 flex flex-col justify-between p-3.5 select-none">
        <div className="space-y-4">
          {/* Blended Emblem & Brand */}
          <div className="flex flex-col items-center text-center pt-1 pb-2">
            {!imgMissing.emblem ? (
              <div className="relative h-16 w-16 mb-2 flex items-center justify-center">
                <img
                  src="/images/nyaya-emblem.png"
                  alt="Nyaya-Gati Emblem"
                  onError={() => markImgMissing("emblem")}
                  className="h-full w-full object-contain mix-blend-lighten"
                  style={{
                    WebkitMaskImage:
                      "radial-gradient(circle, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)",
                    maskImage:
                      "radial-gradient(circle, rgba(0,0,0,1) 62%, rgba(0,0,0,0) 100%)",
                  }}
                />
              </div>
            ) : (
              <div className="h-14 w-14 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 font-bold text-xl mb-2">
                ⚖
              </div>
            )}
            <div className="text-[19px] font-bold tracking-tight text-amber-50 leading-none">
              Nyaya-Gati
            </div>
            <div className="text-[11px] text-slate-400 mt-1.5 leading-snug">
              Judicial Intelligence for a Faster Justice
            </div>
          </div>

          <nav className="space-y-0.5">
            {visibleNavItems.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[12.5px] font-medium transition cursor-pointer ${
                    isActive
                      ? "bg-gradient-to-r from-amber-500/20 via-amber-500/8 to-transparent text-amber-200 border border-amber-400/30 shadow-[inset_2px_0_0_#f59e0b]"
                      : "text-slate-300 hover:bg-slate-900/75 hover:text-slate-100 border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="text-xs opacity-80 w-4 text-center">{item.icon}</span>
                    <span>{item.label}</span>
                  </span>
                  {item.id === "notifications" && unreadNotifications > 0 && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                      {unreadNotifications}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-4 rounded-2xl overflow-hidden border border-slate-800/80 bg-[#090f1b]">
          <div className="relative h-28 w-full overflow-hidden">
            {!imgMissing.bhc && (
              <img
                src="/images/banglore-high-court.png"
                alt="High Court of Bangalore"
                onError={() => markImgMissing("bhc")}
                className="w-full h-full object-cover opacity-85"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to bottom, rgba(0,0,0,0.95) 55%, rgba(0,0,0,0) 100%)",
                  maskImage:
                    "linear-gradient(to bottom, rgba(0,0,0,0.95) 55%, rgba(0,0,0,0) 100%)",
                }}
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#090f1b] via-transparent to-transparent" />
          </div>
          <div className="px-3 pb-3 pt-0.5">
            <div className="text-xs font-bold text-slate-50 leading-snug">
              High Court of Bangalore
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live System
              </span>
              {onOpenFullDesk && (
                <button
                  type="button"
                  onClick={onOpenFullDesk}
                  className="text-[10px] font-semibold text-amber-300 hover:underline cursor-pointer"
                >
                  Full Desk
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="command-header relative h-16 border-b border-slate-800/75 bg-[#060a14]/90 px-6 flex items-center justify-between gap-4 overflow-hidden">
          {!imgMissing.bhc && (
            <img
              src="/images/banglore-high-court.png"
              alt=""
              aria-hidden="true"
              onError={() => markImgMissing("bhc")}
              className="pointer-events-none absolute right-24 -top-2 h-24 w-[480px] object-cover object-top opacity-25 mix-blend-screen"
              style={{
                WebkitMaskImage:
                  "linear-gradient(to left, rgba(0,0,0,0.85) 30%, rgba(0,0,0,0) 100%)",
                maskImage:
                  "linear-gradient(to left, rgba(0,0,0,0.85) 30%, rgba(0,0,0,0) 100%)",
              }}
            />
          )}

          <div className="relative z-10 flex-1 max-w-xl">
            <div className="flex items-center gap-2.5 rounded-xl bg-[#0a111f]/90 border border-slate-800/90 px-3.5 py-2 focus-within:border-amber-400/50">
              <span className="text-slate-400 text-xs font-mono">⌕</span>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cases, parties, or sections... (Ctrl + K)"
                className="w-full bg-transparent text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 outline-none"
              />
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-3">
            {activeNav !== "dashboard" && (
              <button
                type="button"
                onClick={() => setActiveNav("dashboard")}
                className="rounded-lg border border-cyan-400/35 bg-cyan-500/10 hover:bg-cyan-500/20 px-3 py-1.5 text-xs font-semibold text-cyan-200 cursor-pointer"
              >
                ← Overview
              </button>
            )}

            <button
              type="button"
              onClick={() => handleNavClick("notifications")}
              className="relative h-9 w-9 rounded-lg bg-[#0a111f] border border-slate-800 flex items-center justify-center text-slate-300 hover:border-slate-700 cursor-pointer"
              title="Notifications"
            >
              <span className="text-xs">🔔</span>
              {unreadNotifications > 0 && (
                <span className="absolute -top-1.5 -right-1.5 h-4 min-w-4 px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center">
                  {unreadNotifications}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onLogout && onLogout()}
              className="flex items-center gap-2.5 rounded-full bg-[#0a111f]/95 hover:bg-slate-900 border border-slate-800 pl-1.5 pr-3.5 py-1 cursor-pointer"
              title="Click to sign out"
            >
              <div className="h-8 w-8 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-xs font-bold text-amber-300">
                {initials}
              </div>
              <div className="text-left leading-tight">
                <div className="text-xs font-semibold text-slate-100">{displayName}</div>
                <div className="text-[10px] text-slate-400">{displayRole}</div>
              </div>
            </button>
          </div>
        </header>

        {/* Dashboard Body */}
        <main className="command-main flex-1 p-5 space-y-4 max-w-[1640px] w-full mx-auto">

          {(busyAction || statusNote) && (
            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-2 flex items-center justify-between text-xs text-amber-200">
              <span>{busyAction ? `Working: ${busyAction}...` : statusNote}</span>
              {!busyAction && (
                <button
                  type="button"
                  onClick={() => setStatusNote("")}
                  className="text-amber-300/80 hover:text-amber-100 cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          )}

          {/* Top 4 KPI Cards */}
          <section className="command-kpis grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 text-lg">
                  ⚖
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-50 leading-none tabular-nums">
                    {formatIndianNumber(totalCasesCount)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Total Cases</div>
                  <div className="text-[11px] font-medium text-emerald-400 mt-0.5">↑ 12%</div>
                </div>
              </div>
              <svg viewBox="0 0 96 38" className="w-24 h-9 text-emerald-400 shrink-0">
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  d="M4,30 C20,25 30,15 44,21 C58,27 68,11 92,6"
                />
              </svg>
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300 text-lg">
                  ⏳
                </div>
                <div>
                  <div className="text-2xl font-bold text-amber-300 leading-none tabular-nums">
                    {formatIndianNumber(pendingCount)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Pending Cases</div>
                  <div className="text-[11px] font-medium text-amber-400 mt-0.5">↑ 8%</div>
                </div>
              </div>
              <svg viewBox="0 0 96 38" className="w-24 h-9 text-amber-400 shrink-0">
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  d="M4,32 C18,28 34,19 50,22 C66,25 74,12 92,8"
                />
              </svg>
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 text-lg">
                  ✓
                </div>
                <div>
                  <div className="text-2xl font-bold text-emerald-300 leading-none tabular-nums">
                    {formatIndianNumber(disposedCount)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">Disposed</div>
                  <div className="text-[11px] font-medium text-emerald-400 mt-0.5">↑ 15%</div>
                </div>
              </div>
              <svg viewBox="0 0 96 38" className="w-24 h-9 text-cyan-400 shrink-0">
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  d="M4,31 C22,26 36,14 56,18 C72,21 78,9 92,6"
                />
              </svg>
            </div>

            <div className="rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 flex items-center justify-between shadow-lg">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-300 text-lg">
                  ⚠
                </div>
                <div>
                  <div className="text-2xl font-bold text-rose-400 leading-none tabular-nums">
                    {formatIndianNumber(highRiskCount)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">High Risk Cases</div>
                  <div className="text-[11px] font-medium text-rose-400 mt-0.5">↑ 6%</div>
                </div>
              </div>
              <svg viewBox="0 0 96 38" className="w-24 h-9 text-rose-400 shrink-0">
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  d="M4,25 C20,28 36,17 52,20 C68,23 78,10 92,12"
                />
              </svg>
            </div>
          </section>

          {/* Active Module Workspace When Selected */}
          {activeNav !== "dashboard" && (
            <section className="rounded-2xl border border-amber-400/35 bg-[#0c1322] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-2.5">
                <div>
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400">
                    Active Module · {activeNav.toUpperCase()}
                  </span>
                  <h2 className="text-sm font-bold text-slate-50 mt-0.5">
                    {NAV_ITEMS.find((n) => n.id === activeNav)?.label} Workspace
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {realCases.length > 0 && (
                    <select
                      value={activeCaseId}
                      onChange={(e) => setSelectedCaseId(e.target.value)}
                      className="rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1 text-xs text-slate-100 outline-none"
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
                        if (focusCase && onSelectCase) onSelectCase(focusCase);
                        onOpenFullDesk();
                      }}
                      className="rounded-lg bg-amber-500 hover:bg-amber-400 px-3 py-1 text-xs font-semibold text-slate-950 cursor-pointer"
                    >
                      Full Court Desk →
                    </button>
                  )}
                </div>
              </div>

              {activeNav === "prioritization" && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  {(workflowQueue || []).slice(0, 6).map((item: DashboardRecord, idx: number) => (
                    <div
                      key={item.id ?? idx}
                      className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between font-mono text-[10px] text-amber-300">
                        <span>
                          #{idx + 1} · {formatCNR(item.case_id || item.id)}
                        </span>
                        <span>Score: {item.priority_score ?? item.score ?? "High"}</span>
                      </div>
                      <div className="font-semibold text-slate-100">
                        {getReadableCaseName(item, `Queued Matter #${idx + 1}`)}
                      </div>
                      <div className="text-slate-400 text-[11px]">
                        {formatIndianDate(item.next_hearing_date || item.created_at)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeNav !== "prioritization" && (
                <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 text-xs text-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {activeNav === "timeline" &&
                      (timelineResult
                        ? JSON.stringify(timelineResult)
                        : `Estimated disposal window: ~90 days · Next hearing: ${formatIndianDate(
                            focusCase?.next_hearing_date || "2026-12-14"
                          )} (IST).`)}
                    {activeNav === "scheduling" &&
                      (scheduleResult
                        ? JSON.stringify(scheduleResult)
                        : `Recommended Bench: ${benchFilter} · Date: ${formatIndianDate(
                            new Date()
                          )} · 10:30 AM IST.`)}
                    {activeNav === "warnings" &&
                      (earlyWarning
                        ? JSON.stringify(earlyWarning)
                        : "BHC-2023-15432 has been pending for 728+ days.")}
                    {activeNav === "fairness" &&
                      (fairnessResult
                        ? JSON.stringify(fairnessResult)
                        : "Fairness audit evaluates listing equity and disposition balance across benches.")}
                    {activeNav === "explain" &&
                      (explanationResult
                        ? JSON.stringify(explanationResult)
                        : "Factor weights combine statutory urgency, pendency age, adjournments, and case merit.")}
                    {activeNav === "notifications" &&
                      `Synced ${formatIndianNumber(
                        notifications.length
                      )} notifications (${formatIndianDateTimeIST(new Date())}).`}
                    {(activeNav === "intelligence" ||
                      activeNav === "analytics" ||
                      activeNav === "settings") &&
                      `${focusCnr} · ${getReadableCaseName(focusCase)} · Valuation ${formatINR(
                        focusCase?.claim_amount || 42500000
                      )}`}
                  </span>
                  <span className="font-mono text-[11px] text-cyan-300">
                    {formatIndianDateTimeIST(new Date())}
                  </span>
                </div>
              )}
            </section>
          )}

          {/* Middle Row: Case Intelligence Network + AI Insights & Judicial Workload */}
          <section className="command-middle-grid grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="command-network-panel lg:col-span-8 rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0b1322]/95 to-[#070b15]/95 p-4 flex flex-col min-h-[435px] shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-amber-300 text-sm">🕸</span>
                  <span className="text-slate-100 text-sm font-semibold">
                    Case Intelligence Network
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={benchFilter}
                    onChange={(e) => setBenchFilter(e.target.value)}
                    className="rounded-lg bg-[#0d1628] border border-slate-700/80 px-2.5 py-1 text-xs text-slate-200 outline-none"
                  >
                    <option value="Bangalore High Court">Bangalore High Court</option>
                    <option value="Principal Civil Bench">Principal Civil Bench</option>
                    <option value="Criminal & Bail Bench">Criminal &amp; Bail Bench</option>
                  </select>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-400/30 px-2.5 py-0.5 text-[11px] text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Live
                  </span>
                </div>
              </div>

              <div className="command-network-canvas relative flex-1 rounded-xl bg-[#050912] border border-slate-800/70 overflow-hidden min-h-[360px] flex">
                {/* Left Vertical Mini Controls */}
                <div className="z-10 flex flex-col gap-2 p-2.5 border-r border-slate-800/40 bg-[#070c17]/75">
                  <button
                    type="button"
                    onClick={() => setGraphScale(1)}
                    className="h-7 w-7 rounded-md bg-cyan-500/25 border border-cyan-400/50 text-cyan-200 text-xs cursor-pointer"
                    title="Network Topology"
                  >
                    ◎
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick("analytics")}
                    className="h-7 w-7 rounded-md bg-slate-900/90 border border-slate-800 text-slate-300 text-xs cursor-pointer"
                    title="Analytics"
                  >
                    ◔
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavClick("intelligence")}
                    className="h-7 w-7 rounded-md bg-slate-900/90 border border-slate-800 text-slate-300 text-xs cursor-pointer"
                    title="Layers"
                  >
                    ❖
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setGraphScale((s) => Math.min(1.2, Number((s + 0.1).toFixed(2))))
                    }
                    className="h-7 w-7 rounded-md bg-slate-900/90 border border-slate-800 text-slate-300 text-xs cursor-pointer"
                    title="Zoom In"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setGraphScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))
                    }
                    className="h-7 w-7 rounded-md bg-slate-900/90 border border-slate-800 text-slate-300 text-xs cursor-pointer"
                    title="Zoom Out"
                  >
                    −
                  </button>
                </div>

                {/* Network Topology Graph */}
                <div
                  className="flex-1 h-full transition-transform duration-200"
                  style={{ transform: `scale(${graphScale})` }}
                >
                  <svg
                    viewBox="0 0 820 375"
                    className="w-full h-full"
                    role="img"
                    aria-label="Case Intelligence Network"
                  >
                    <defs>
                      <radialGradient id="ngFieldGlow" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.26" />
                        <stop offset="48%" stopColor="#0ea5e9" stopOpacity="0.11" />
                        <stop offset="100%" stopColor="#050912" stopOpacity="0" />
                      </radialGradient>
                      <radialGradient id="ngCoreAura" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.34" />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                      </radialGradient>
                    </defs>

                    <ellipse cx="410" cy="188" rx="360" ry="165" fill="url(#ngFieldGlow)" />
                    <ellipse
                      cx="410"
                      cy="188"
                      rx="270"
                      ry="126"
                      fill="none"
                      stroke="rgba(56, 189, 248, 0.15)"
                      strokeDasharray="2 5"
                    />
                    <ellipse
                      cx="410"
                      cy="188"
                      rx="175"
                      ry="84"
                      fill="none"
                      stroke="rgba(245, 158, 11, 0.16)"
                    />

                    {/* Ambient Stars */}
                    {[
                      [110, 65],
                      [300, 48],
                      [520, 52],
                      [710, 120],
                      [90, 265],
                      [315, 330],
                      [515, 326],
                      [720, 255],
                      [640, 65],
                      [175, 315],
                    ].map(([dx, dy], idx) => (
                      <circle
                        key={idx}
                        cx={dx}
                        cy={dy}
                        r="2"
                        fill={idx % 2 === 0 ? "#38bdf8" : "#fbbf24"}
                        opacity="0.45"
                      />
                    ))}

                    {/* Soft Curved Connectors to Central Node */}
                    {[
                      { x: 245, y: 92, cx: 315, cy: 118 },
                      { x: 595, y: 94, cx: 515, cy: 120 },
                      { x: 155, y: 188, cx: 265, cy: 178 },
                      { x: 665, y: 188, cx: 555, cy: 180 },
                      { x: 245, y: 290, cx: 320, cy: 255 },
                      { x: 590, y: 290, cx: 505, cy: 255 },
                      { x: 410, y: 54, cx: 410, cy: 112 },
                      { x: 410, y: 322, cx: 410, cy: 262 },
                    ].map((sp, i) => (
                      <path
                        key={i}
                        fill="none"
                        d={`M 410 188 Q ${sp.cx} ${sp.cy} ${sp.x} ${sp.y}`}
                        stroke={
                          selectedNodeKey === String(i)
                            ? "#fbbf24"
                            : "rgba(56, 189, 248, 0.34)"
                        }
                        strokeWidth={selectedNodeKey === String(i) ? "2.2" : "1.5"}
                      />
                    ))}

                    {/* Central Hub */}
                    <g
                      className="cursor-pointer"
                      onClick={() => {
                        setSelectedNodeKey("center");
                        if (focusCase && onSelectCase) onSelectCase(focusCase);
                      }}
                    >
                      <circle cx="410" cy="188" r="72" fill="url(#ngCoreAura)" />
                      <circle
                        cx="410"
                        cy="188"
                        r="48"
                        fill="rgba(245, 158, 11, 0.16)"
                        stroke="#f59e0b"
                        strokeWidth="2.5"
                      />
                      <text
                        x="410"
                        y="172"
                        textAnchor="middle"
                        fill="#fde68a"
                        fontSize="14"
                        fontWeight="700"
                      >
                        ⚖
                      </text>
                      <text
                        x="410"
                        y="189"
                        textAnchor="middle"
                        fill="#fbbf24"
                        fontSize="10.5"
                        fontWeight="700"
                      >
                        {focusCnr}
                      </text>
                      <text
                        x="410"
                        y="203"
                        textAnchor="middle"
                        fill="#f8fafc"
                        fontSize="9.5"
                      >
                        High Priority
                      </text>
                    </g>

                    {[
                      {
                        k: "0",
                        x: 245,
                        y: 92,
                        title: "Petitioner",
                        sub: `(${focusPetitioner})`,
                        fill: "#38bdf8",
                      },
                      {
                        k: "1",
                        x: 595,
                        y: 94,
                        title: "Prediction",
                        sub: "(87% Conviction)",
                        fill: "#34d399",
                      },
                      {
                        k: "2",
                        x: 155,
                        y: 188,
                        title: "Legal Category",
                        sub: `(${focusCategory})`,
                        fill: "#22c55e",
                      },
                      {
                        k: "3",
                        x: 665,
                        y: 188,
                        title: "Respondent",
                        sub: `(${focusRespondent})`,
                        fill: "#a78bfa",
                      },
                      {
                        k: "4",
                        x: 245,
                        y: 290,
                        title: "Previous Hearings",
                        sub: `(${formatIndianNumber(focusCase?.adjournments ?? 5)})`,
                        fill: "#f59e0b",
                      },
                      {
                        k: "5",
                        x: 590,
                        y: 290,
                        title: "Similar Cases",
                        sub: "(8)",
                        fill: "#fb923c",
                      },
                      {
                        k: "6",
                        x: 410,
                        y: 54,
                        title: "Related Cases",
                        sub: `(${formatIndianNumber(realCases.length || 12)})`,
                        fill: "#60a5fa",
                      },
                      {
                        k: "7",
                        x: 410,
                        y: 322,
                        title: "Documents",
                        sub: `(${formatIndianNumber(petitions?.length || 24)})`,
                        fill: "#38bdf8",
                      },
                    ].map((node) => (
                      <g
                        key={node.k}
                        className="cursor-pointer"
                        onClick={() => setSelectedNodeKey(node.k)}
                      >
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="13"
                          fill={node.fill}
                          fillOpacity="0.14"
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r="6.5"
                          fill={node.fill}
                          fillOpacity="0.45"
                          stroke={node.fill}
                          strokeWidth="2"
                        />
                        <text
                          x={node.x}
                          y={node.y - 14}
                          textAnchor="middle"
                          fill="#f1f5f9"
                          fontSize="11"
                          fontWeight="600"
                        >
                          {node.title}
                        </text>
                        <text
                          x={node.x}
                          y={node.y + 21}
                          textAnchor="middle"
                          fill="#94a3b8"
                          fontSize="10"
                        >
                          {node.sub}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              </div>
            </div>

            {/* Right Column: Blended Lady Justice AI Insights + Judicial Workload */}
            <div className="command-insights-column lg:col-span-4 flex flex-col gap-4">
              <div className="command-insights relative rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 space-y-2.5 overflow-hidden shadow-lg">
                {!imgMissing.lady && (
                  <img
                    src="/images/lady-justice-ai.png"
                    alt="Lady Justice"
                    onError={() => markImgMissing("lady")}
                    className="pointer-events-none absolute right-0 bottom-0 h-52 w-36 object-contain opacity-80 mix-blend-lighten"
                    style={{
                      WebkitMaskImage:
                        "radial-gradient(ellipse at 65% 55%, rgba(0,0,0,1) 45%, rgba(0,0,0,0) 85%)",
                      maskImage:
                        "radial-gradient(ellipse at 65% 55%, rgba(0,0,0,1) 45%, rgba(0,0,0,0) 85%)",
                    }}
                  />
                )}
                <div className="relative z-10 flex items-center justify-between">
                  <span className="text-sm font-semibold text-amber-300">✦ AI Insights</span>
                  <button
                    type="button"
                    onClick={() => handleNavClick("warnings")}
                    className="text-[11px] text-amber-300/90 hover:underline cursor-pointer"
                  >
                    View Details →
                  </button>
                </div>

                <div className="relative z-10 space-y-2 text-xs pr-20">
                  <div className="rounded-xl bg-rose-950/45 border border-rose-500/30 p-2.5 backdrop-blur-[1px]">
                    <div className="font-semibold text-rose-300">▲ Case Aging Alert</div>
                    <p className="text-slate-300 text-[11px] mt-0.5 leading-snug">
                      {earlyWarning?.summary ||
                        "BHC-2023-15432 has been pending for 728+ days."}
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/25 p-2.5 backdrop-blur-[1px]">
                    <div className="font-semibold text-emerald-300">↗ Disposal Rate Improved</div>
                    <p className="text-slate-300 text-[11px] mt-0.5 leading-snug">
                      ↑ 12.4% compared to last quarter
                    </p>
                  </div>

                  <div className="rounded-xl bg-indigo-950/40 border border-indigo-500/30 p-2.5 backdrop-blur-[1px]">
                    <div className="font-semibold text-indigo-300">✦ Prediction Insight</div>
                    <p className="text-slate-300 text-[11px] mt-0.5 leading-snug">
                      {judgeAnalytics?.insight ||
                        "This case is likely to be disposed within 90 days (87% confidence)."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="command-workload rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 flex-1 flex flex-col justify-between shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-slate-100">
                    Judicial Workload
                  </span>
                  <select
                    value={workloadRange}
                    onChange={(e) =>
                      setWorkloadRange(e.target.value as "6 Months" | "1 Year")
                    }
                    className="rounded-lg bg-[#0d1628] border border-slate-700/80 px-2 py-1 text-[11px] text-slate-200 outline-none"
                  >
                    <option value="6 Months">6 Months</option>
                    <option value="1 Year">1 Year</option>
                  </select>
                </div>

                <div className="grid grid-cols-6 gap-2 items-end h-32 pt-2">
                  {workloadBars.map((b) => (
                    <div
                      key={b.m}
                      className="flex flex-col items-center gap-1 h-full justify-end"
                    >
                      <div className="w-full flex items-end justify-center gap-1 h-24">
                        <div
                          style={{ height: `${Math.min(100, b.p)}%` }}
                          className="w-2.5 rounded-t bg-gradient-to-t from-cyan-500/75 to-cyan-300"
                          title={`Pending: ${b.p}`}
                        />
                        <div
                          style={{ height: `${Math.min(100, b.d)}%` }}
                          className="w-2.5 rounded-t bg-gradient-to-t from-amber-500/75 to-amber-300"
                          title={`Disposed: ${b.d}`}
                        />
                      </div>
                      <span className="text-[10px] text-slate-400">{b.m}</span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-4 mt-2 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-cyan-400" />
                    Pending
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    Disposed
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Bottom Row */}
          <section className="command-bottom-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
            <div className="command-trends xl:col-span-3 rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 flex flex-col justify-between shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-100">Case Trends</span>
                <select
                  value={trendRange}
                  onChange={(e) =>
                    setTrendRange(e.target.value as "1 Year" | "6 Months")
                  }
                  className="rounded-lg bg-[#0d1628] border border-slate-700/80 px-2 py-1 text-[11px] text-slate-200 outline-none"
                >
                  <option value="1 Year">1 Year</option>
                  <option value="6 Months">6 Months</option>
                </select>
              </div>

              <div className="command-trend-legend flex items-center justify-end gap-3 text-[10px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  Pending
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  Disposed
                </span>
              </div>

              <svg viewBox="0 0 240 110" className="w-full h-28">
                <path d="M28 12H235 M28 35H235 M28 58H235 M28 81H235" stroke="rgba(148,163,184,0.12)" strokeWidth="1" />
                <path d="M28 10V88" stroke="rgba(148,163,184,0.18)" strokeWidth="1" />
                <text x="1" y="85" fill="#64748b" fontSize="8">0K</text>
                <text x="1" y="62" fill="#64748b" fontSize="8">2K</text>
                <text x="1" y="39" fill="#64748b" fontSize="8">4K</text>
                <text x="1" y="16" fill="#64748b" fontSize="8">6K</text>
                <path
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  d="M28,82 C55,62 81,72 115,48 C151,26 189,49 230,28"
                />
                <path
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  d="M28,64 C53,73 83,43 122,52 C161,61 195,28 230,20"
                />
                <circle cx="115" cy="48" r="2.5" fill="#38bdf8" />
                <circle cx="195" cy="28" r="2.5" fill="#f59e0b" />
              </svg>

              <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                <span>2024 Jan</span>
                <span>Apr</span>
                <span>Jul</span>
                <span>Oct</span>
                <span>Dec</span>
              </div>
            </div>

            <div className="command-priority-card xl:col-span-3 rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 flex flex-col justify-between shadow-lg">
              <div className="text-sm font-semibold text-slate-100 mb-2">
                Case Priority Distribution
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="command-priority-ring relative h-24 w-24 rounded-full flex flex-col items-center justify-center shrink-0">
                  <span className="relative z-10 text-sm font-bold text-slate-50 tabular-nums">
                    {formatIndianNumber(totalCasesCount)}
                  </span>
                  <span className="relative z-10 text-[10px] text-slate-400">Total</span>
                </div>
                <div className="flex-1 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      Low
                    </span>
                    <span className="font-mono text-slate-200">52.3%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      Medium
                    </span>
                    <span className="font-mono text-slate-200">32.1%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      High
                    </span>
                    <span className="font-mono text-slate-200">15.6%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="command-categories-card xl:col-span-3 rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 flex flex-col justify-between shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-slate-100">
                  Top Court Categories
                </span>
                {onOpenFullDesk && (
                  <button
                    type="button"
                    onClick={onOpenFullDesk}
                    className="text-[11px] text-amber-300 hover:underline cursor-pointer"
                  >
                    View All →
                  </button>
                )}
              </div>
              <div className="space-y-2.5 text-xs">
                {categoryDistribution.map((cat) => (
                  <div key={cat.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">{cat.label}</span>
                      <span className="font-mono text-slate-200">{cat.pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800/90 overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, Math.max(8, cat.pct * 2.5))}%` }}
                        className={`h-full rounded-full bg-gradient-to-r ${cat.color}`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom-Right Quote Card with Blended Image */}
            <div className="command-quote-card relative xl:col-span-3 rounded-2xl border border-amber-400/20 bg-[#080d18] overflow-hidden p-4 flex flex-col justify-end min-h-[150px] shadow-lg">
              {!imgMissing.quote && (
                <img
                  src="/images/supreme-court-quote.png"
                  alt="Indian Judiciary"
                  onError={() => markImgMissing("quote")}
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-80"
                  style={{
                    WebkitMaskImage:
                      "linear-gradient(to top, rgba(0,0,0,0.45) 0%, rgba(0,0,0,1) 65%)",
                    maskImage:
                      "linear-gradient(to top, rgba(0,0,0,0.45) 0%, rgba(0,0,0,1) 65%)",
                  }}
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-[#04070e]/95 via-[#04070e]/55 to-transparent" />
              <div className="relative z-10 ml-auto my-auto max-w-[62%] text-right">
                <p className="text-sm font-bold text-slate-50 leading-snug">
                  &ldquo;Justice Delayed is Justice Denied&rdquo;
                </p>
                <p className="text-xs text-amber-300 mt-1">— Indian Judiciary</p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
