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
  case_number?: string | number | null;
  lawyer_id?: string | number | null;
  litigant_id?: string | number | null;
  status?: string | null;
  final_priority?: string | null;
  case_type?: string | null;
  category?: string | null;
  description?: string | null;
  assigned_lawyer_username?: string | null;
  confidence_level?: number | string | null;
  courtroom_name?: string | null;
  duration_minutes?: number | string | null;
  hearing_type?: string | null;
  judge_username?: string | null;
  hearing_id?: string | number | null;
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
  filing_date?: string | Date | null;
  next_hearing_date?: string | Date | null;
  hearing_date?: string | Date | null;
  scheduled_start?: string | Date | null;
  estimated_disposal_date?: string | Date | null;
  created_at?: string | Date | null;
  updated_at?: string | Date | null;
  summary?: string | null;
  insight?: string | null;
  filename?: string | null;
  document_type?: string | null;
}

interface ClerkCaseDocument {
  id: string;
  docType: string;
  title: string;
  notes: string;
  createdAt: string;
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
  { id: "settings", label: "Settings", icon: "⚙" },
];

// Role-based allowed navigation tabs & capabilities for Nyaya-Gati
const ROLE_ALLOWED_TABS: Record<string, string[]> = {
  clerk: [
    "dashboard",
    "intelligence",
    "timeline",
    "scheduling",
    "documents",
  ],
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
  clerk: {
    badge: "COURT REGISTRY & INTAKE WORKSPACE",
    title: "Clerk Filing & Case Intake Portal",
    subtitle: "Focused on case registration, record updates, filing documents, timeline views, and hearing schedules.",
    allowedHint: "Limited to Registry Intake, Documents, Timeline & Schedule",
  },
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

function formatCaseNumberForDisplay(
  rawCaseNumber: unknown,
  caseType?: unknown,
  title?: unknown,
  description?: unknown
): string {
  const raw = String(rawCaseNumber ?? "CASE").trim() || "CASE";
  const meta = `${String(caseType ?? "")} ${String(title ?? "")} ${String(description ?? "")}`.toLowerCase();
  const isCriminal =
    /\bcriminal\b/.test(meta) ||
    meta.includes("103 bns") ||
    meta.includes("murder") ||
    /\bfir\b/.test(meta) ||
    meta.includes("chargesheet");
  if (isCriminal && /^NG-CIV-/i.test(raw)) {
    return raw.replace(/^NG-CIV-/i, "NG-CRIM-");
  }
  return raw;
}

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
  const isLawyer = normalizedRole === "lawyer" || /lawyer|advocate|counsel/i.test(String(role ?? ''));
  const isCommandRole = ["judge", "admin", "clerk", "registrar"].includes(normalizedRole) || isLawyer;
  const rolePortalMeta = ROLE_PORTAL_META[normalizedRole] ?? null;

  const visibleNavItems = useMemo(() => {
    const extendedItems = [
      ...NAV_ITEMS,
      { id: "documents", label: "Documents & Brief Prep", icon: "▤" },
    ];
    if (isLawyer) {
      const lawyerOrder = [
        "dashboard",
        "intelligence",
        "timeline",
        "scheduling",
        "documents",
        "explain",
      ];
      return lawyerOrder
        .map((id) => extendedItems.find((item) => item.id === id))
        .filter((item): item is (typeof extendedItems)[number] => Boolean(item))
        .map((item) =>
          item.id === "scheduling" ? { ...item, label: "My Schedule" } : item
        );
    }
    if (normalizedRole === "judge") return NAV_ITEMS.filter((item) => !["documents", "settings", "analytics"].includes(item.id));
    if (normalizedRole === "clerk") {
      const clerkTabs = ROLE_ALLOWED_TABS.clerk ?? [];
      return extendedItems.filter((item) => clerkTabs.includes(item.id));
    }
      if (isCommandRole) return NAV_ITEMS.filter((item) => item.id !== "documents");
    const allowedTabsForRole = ROLE_ALLOWED_TABS[normalizedRole] ?? [];
    return NAV_ITEMS.filter((item) => allowedTabsForRole.includes(item.id));
  }, [isCommandRole, isLawyer, normalizedRole]);

  const [activeNav, setActiveNav] = useState<string>("dashboard");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [benchFilter, setBenchFilter] = useState<string>("Bangalore High Court");
  const [workloadRange, setWorkloadRange] = useState<"6 Months" | "1 Year">("6 Months");
  const [trendRange, setTrendRange] = useState<"1 Year" | "6 Months">("1 Year");
  const [selectedNodeKey, setSelectedNodeKey] = useState<string>("center");
  const [selectedCaseId, setSelectedCaseId] = useState<string>("");
  const [clerkCaseTitle, setClerkCaseTitle] = useState<string>("");
  const [clerkCaseType, setClerkCaseType] = useState<"CRIMINAL" | "CIVIL">("CRIMINAL");
  const [clerkCategory, setClerkCategory] = useState<string>("Sessions / Murder (Sec 103 BNS)");
  const [clerkFilingDate, setClerkFilingDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [clerkDescription, setClerkDescription] = useState<string>("");
  const [clerkSubmitting, setClerkSubmitting] = useState<boolean>(false);
  const [clerkFeedback, setClerkFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [clerkCreatedCases, setClerkCreatedCases] = useState<DashboardRecord[]>([]);
  const [clerkDocCaseId, setClerkDocCaseId] = useState("");
  const [clerkDocsByCase, setClerkDocsByCase] = useState<Record<string, ClerkCaseDocument[]>>({});
  const [clerkDocType, setClerkDocType] = useState("FIR_COPY");
  const [clerkDocTitle, setClerkDocTitle] = useState("");
  const [clerkDocNotes, setClerkDocNotes] = useState("");
  const [clerkDocMsg, setClerkDocMsg] = useState("");
  const [assignableUsers, setAssignableUsers] = useState<
    { id: string; username: string; role: string; is_active: boolean }[]
  >([]);
  const [assignLawyerId, setAssignLawyerId] = useState<string>("");
  const [assignLitigantId, setAssignLitigantId] = useState<string>("");
  const [portalCaseAssignments, setPortalCaseAssignments] = useState<
    Record<string, { lawyer_id: string | null; litigant_id: string | null }>
  >({});
  const [assignBusy, setAssignBusy] = useState<boolean>(false);
  const [assignMsg, setAssignMsg] = useState<string>("");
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
    if (normalizedRole !== "clerk") return;
    let active = true;
    (async () => {
      try {
        const token =
          typeof window !== "undefined"
            ? window.localStorage.getItem("nyayagati_token") ||
              window.localStorage.getItem("access_token") ||
              ""
            : "";
        const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
        const res = await fetch(`${apiBase}/users/assignable`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const rows = await res.json();
          if (active && Array.isArray(rows)) {
            setAssignableUsers(rows);
          }
        }
      } catch {
        // ignore if backend not reachable yet
      }
    })();
    return () => {
      active = false;
    };
  }, [normalizedRole]);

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

  const lawyerOverview = roleDashboard?.overview || {};
  const lawyerPortalCases = useMemo(() => {
    const dashCases = Array.isArray(roleDashboard?.cases) ? roleDashboard.cases : [];
    if (realCases.length > 0) {
      const byId = new Map(
        dashCases.map((item) => [String(item.case_id ?? item.id ?? ""), item]),
      );
      return realCases.map((item) => ({
        ...item,
        ...byId.get(String(item.id ?? "")),
      }));
    }
    return dashCases;
  }, [realCases, roleDashboard]);

  const lawyerMyCasesCount = useMemo(() => {
    const raw = lawyerOverview.my_cases ?? lawyerOverview.total_cases ?? lawyerOverview.assigned_cases;
    if (raw != null && raw !== "") return Number(raw) || 0;
    return lawyerPortalCases.length;
  }, [lawyerOverview, lawyerPortalCases]);

  const lawyerActiveTrialsCount = useMemo(() => {
    const raw = lawyerOverview.active_trials ?? lawyerOverview.pending_cases ?? lawyerOverview.active_cases;
    if (raw != null && raw !== "") return Number(raw) || 0;
    return lawyerPortalCases.filter((item) => {
      const st = String(item.status || "").toUpperCase();
      return !["DISPOSED", "CLOSED", "COMPLETED", "DISMISSED"].includes(st);
    }).length;
  }, [lawyerOverview, lawyerPortalCases]);

  const lawyerCompletedCount = useMemo(() => {
    const raw = lawyerOverview.completed ?? lawyerOverview.completed_cases ?? lawyerOverview.disposed_cases;
    if (raw != null && raw !== "") return Number(raw) || 0;
    return lawyerPortalCases.filter((item) => {
      const st = String(item.status || "").toUpperCase();
      return ["DISPOSED", "CLOSED", "COMPLETED", "DISMISSED"].includes(st);
    }).length;
  }, [lawyerOverview, lawyerPortalCases]);

  const lawyerUrgentHearingsCount = useMemo(() => {
    const raw = lawyerOverview.urgent_hearings ?? lawyerOverview.upcoming_hearings_count ?? lawyerOverview.high_risk_cases;
    if (raw != null && raw !== "") return Number(raw) || 0;
    const upcomingLen = Array.isArray(roleDashboard?.upcoming_hearings)
      ? roleDashboard.upcoming_hearings.length
      : 0;
    if (upcomingLen > 0) return upcomingLen;
    return lawyerPortalCases.filter((item) => {
      const prio = String(item.final_priority || "").toUpperCase();
      const risk = String(item.risk_level || "").toUpperCase();
      return (
        ["CRITICAL", "HIGH"].includes(prio) ||
        risk === "HIGH" ||
        Number(item.priority_score || 0) >= 0.75 ||
        Number(item.adjournments || 0) >= 3
      );
    }).length;
  }, [lawyerOverview, roleDashboard, lawyerPortalCases]);

  const lawyerScheduleItems = useMemo(() => {
    const fromApi = Array.isArray(roleDashboard?.upcoming_hearings)
      ? roleDashboard.upcoming_hearings
      : [];
    const sourceList = fromApi.length > 0 ? fromApi : lawyerPortalCases;
    return sourceList.slice(0, 5).map((item: any, idx: number) => {
      const dt =
        item?.next_hearing_date ||
        item?.hearing_date ||
        item?.scheduled_start ||
        item?.filing_date ||
        item?.created_at;
      const shortDate = dt
        ? new Date(String(dt)).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })
        : `Slot ${idx + 1} IST`;
      const code = String(
        item?.case_number || item?.cnr || formatCNR(item?.id) || `CASE-${idx + 1}`
      );
      return {
        key: String(item?.id ?? idx),
        label: `${shortDate} - ${code}`,
        caseObj: item,
      };
    });
  }, [roleDashboard, lawyerPortalCases]);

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

  const priorityPctSplit = useMemo(() => {
    const src = isLawyer ? lawyerPortalCases : realCases;
    const total = src.length;
    if (!total) return { low: "52.3", medium: "32.1", high: "15.6" };
    let low = 0;
    let medium = 0;
    let high = 0;
    for (const c of src) {
      const raw = String(
        c?.final_priority || c?.priority || c?.urgency_priority || c?.risk_level || ""
      )
        .trim()
        .toUpperCase();
      const urg = Number(c?.urgency_score ?? NaN);
      if (
        raw.includes("HIGH") ||
        raw.includes("CRIT") ||
        raw.includes("URGENT") ||
        (!raw && Number.isFinite(urg) && urg >= 75)
      ) {
        high += 1;
      } else if (
        raw.includes("MED") ||
        raw.includes("MOD") ||
        (!raw && Number.isFinite(urg) && urg >= 45)
      ) {
        medium += 1;
      } else {
        low += 1;
      }
    }
    return {
      low: ((low / total) * 100).toFixed(1),
      medium: ((medium / total) * 100).toFixed(1),
      high: ((high / total) * 100).toFixed(1),
    };
  }, [isLawyer, lawyerPortalCases, realCases]);

  const meritScreeningSummary = useMemo(() => {
    const src = isLawyer ? lawyerPortalCases : realCases;
    if (!src.length) {
      return {
        verifiedCount: 0,
        flaggedCount: 0,
        focusStatus: "Pending Screening",
        detail: "No assigned matters in active queue.",
      };
    }

    let flaggedCount = 0;
    let verifiedCount = 0;

    for (const c of src) {
      const explicitFlag =
        Boolean(c?.is_frivolous) ||
        Boolean(c?.frivolous_flag) ||
        String(c?.merit_status || c?.screening_status || "")
          .trim()
          .toLowerCase()
          .includes("frivolous") ||
        (typeof c?.merit_score === "number" && c.merit_score < 0.45);

      if (explicitFlag) {
        flaggedCount += 1;
      } else {
        verifiedCount += 1;
      }
    }

    const focusFlagged =
      Boolean(focusCase?.is_frivolous) ||
      Boolean(focusCase?.frivolous_flag) ||
      String(focusCase?.merit_status || focusCase?.screening_status || "")
        .trim()
        .toLowerCase()
        .includes("frivolous") ||
      (typeof focusCase?.merit_score === "number" && focusCase.merit_score < 0.45);

    return {
      verifiedCount,
      flaggedCount,
      focusStatus: focusFlagged ? "Low-Merit / Frivolous Flag" : "Merit Screening Passed",
      detail: `${verifiedCount} merit-clear · ${flaggedCount} screening review · Focus: ${focusCnr}`,
    };
  }, [isLawyer, lawyerPortalCases, realCases, focusCase, focusCnr]);

  const lawyerChecklistMetrics = useMemo(() => {
    const src = isLawyer ? lawyerPortalCases : realCases;
    if (!src.length) {
      return {
        highUrgencyCount: 0,
        avgUrgency: 0,
        focusUrgency: 65,
        focusPriorityLabel: "MODERATE",
        adjournmentAlertText: "No active adjournment or hearing aging alerts.",
        scheduleConflictText: "Conflict-Free IST Schedule",
        hasScheduleConflict: false,
        similarPrecedentsCount: 0,
        dynamicScheduleTiles: [] as { key: string; label: string; caseObj: any }[],
      };
    }

    let highUrgencyCount = 0;
    let urgencySum = 0;
    let maxAdjCase: any = null;
    let maxAdjCount = -1;
    const seenDates = new Set<string>();
    let overlapCount = 0;

    for (const c of src) {
      const urg = Number(c?.urgency_score ?? 62);
      const safeUrg = Number.isFinite(urg) ? urg : 62;
      urgencySum += safeUrg;
      if (safeUrg >= 75 || String(c?.final_priority || c?.priority || "").toUpperCase().includes("HIGH")) {
        highUrgencyCount += 1;
      }
      const adj = Number(c?.adjournments ?? 0);
      if (adj > maxAdjCount) {
        maxAdjCount = adj;
        maxAdjCase = c;
      }
      const dateStr = String(c?.next_hearing_date || c?.hearing_date || "").slice(0, 10);
      if (dateStr) {
        if (seenDates.has(dateStr)) overlapCount += 1;
        seenDates.add(dateStr);
      }
    }

    const focusUrgRaw = Number(focusCase?.urgency_score ?? Math.round(urgencySum / src.length));
    const focusUrgency = Number.isFinite(focusUrgRaw) ? Math.round(focusUrgRaw) : 65;
    const focusPriorityLabel = String(
      focusCase?.final_priority ||
        focusCase?.priority ||
        (focusUrgency >= 75 ? "HIGH PRIORITY" : focusUrgency >= 45 ? "MODERATE PRIORITY" : "STANDARD")
    ).toUpperCase();

    const maxAdjCnr = maxAdjCase ? formatCNR(maxAdjCase?.id) : focusCnr;
    const adjournmentAlertText =
      maxAdjCount >= 2
        ? `${maxAdjCnr} — ${maxAdjCount} adjournments logged; priority hearing prep advised.`
        : `${focusCnr} — Docket active (${src.length} assigned matters, ${highUrgencyCount} high-urgency).`;

    const focusCat = String(focusCase?.category || focusCase?.case_type || "").toLowerCase();
    const similarPrecedentsCount = src.filter((c) => {
      const cat = String(c?.category || c?.case_type || "").toLowerCase();
      return focusCat && cat && cat === focusCat;
    }).length;

    const dynamicScheduleTiles = src.slice(0, 5).map((c, idx) => {
      const rawDate = String(c?.next_hearing_date || c?.hearing_date || "").slice(0, 10);
      const dateLabel = rawDate || `Slot ${idx + 1} IST`;
      return {
        key: String(c?.id ?? idx),
        label: `${dateLabel} · ${formatCNR(c?.id)}`,
        caseObj: c,
      };
    });

    return {
      highUrgencyCount,
      avgUrgency: Math.round(urgencySum / src.length),
      focusUrgency,
      focusPriorityLabel,
      adjournmentAlertText,
      scheduleConflictText:
        overlapCount > 0
          ? `${overlapCount} Date Overlap${overlapCount > 1 ? "s" : ""} Flagged`
          : "Conflict-Free IST Schedule",
      hasScheduleConflict: overlapCount > 0,
      similarPrecedentsCount: Math.max(1, similarPrecedentsCount),
      dynamicScheduleTiles,
    };
  }, [isLawyer, lawyerPortalCases, realCases, focusCase, focusCnr]);

  if (
    normalizedRole === "litigant" ||
    normalizedRole === "clerk" ||
    normalizedRole === "lawyer"
  ) {
    const dashboardCasesById = new Map(
      (roleDashboard?.cases ?? []).map((item) => [
        String(item.case_id ?? item.id ?? ""),
        item,
      ]),
    );
    const basePortalCases = realCases.length
      ? realCases.map((item) => ({
          ...item,
          ...dashboardCasesById.get(String(item.id ?? "")),
        }))
      : roleDashboard?.cases ?? [];
    const mergedPortalMap = new Map<string, DashboardRecord>();
    for (const c of [...clerkCreatedCases, ...basePortalCases]) {
      const cid = String(c.case_id ?? c.id ?? c.case_number ?? "");
      if (cid && !mergedPortalMap.has(cid)) {
        mergedPortalMap.set(cid, {
          ...c,
          ...portalCaseAssignments[cid],
        });
      }
    }
    const portalCases = Array.from(mergedPortalMap.values());
    const activePortalCase =
      portalCases.find(
        (item) => String(item.case_id ?? item.id ?? "") === selectedCaseId,
      ) ?? portalCases[0] ?? null;
    const activePortalCaseId = activePortalCase
      ? String(activePortalCase.case_id ?? activePortalCase.id ?? "")
      : "";
    const portalHearings = roleDashboard?.upcoming_hearings ?? [];
    const portalNavItems =
      normalizedRole === "clerk"
        ? [
            { id: "dashboard", label: "Case Intake & Registry" },
            { id: "case-status", label: "Case Records & Status" },
            { id: "documents", label: "Evidence & Filings" },
            { id: "hearings", label: "Cause List & Hearings" },
            { id: "timeline", label: "Case Timeline" },
          ]
        : normalizedRole === "lawyer"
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
                  const externalRoutes =
                    normalizedRole === "lawyer"
                      ? ["intelligence", "timeline", "scheduling", "documents", "explain"]
                      : ["intelligence", "scheduling", "documents", "explain"];
                  if (normalizedRole !== "clerk" && externalRoutes.includes(item.id)) {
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

            {activeNav === "dashboard" && normalizedRole === "clerk" && (() => {
              const handleRegisterCase = async (e: React.FormEvent) => {
                e.preventDefault();
                if (!clerkCaseTitle.trim()) {
                  setClerkFeedback({ ok: false, message: "Please enter the case title (e.g., State of Karnataka vs. Arun Gowda)." });
                  return;
                }
                setClerkSubmitting(true);
                setClerkFeedback(null);
                try {
                  const token =
                    typeof window !== "undefined"
                      ? window.localStorage.getItem("nyayagati_token") ||
                        window.localStorage.getItem("access_token") ||
                        ""
                      : "";
                  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
                  const res = await fetch(`${apiBase}/cases/`, {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                      ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    },
                    body: JSON.stringify({
                      title: clerkCaseTitle.trim(),
                      case_type: clerkCaseType,
                      category: clerkCategory.trim() || null,
                      filing_date: clerkFilingDate || null,
                      description: clerkDescription.trim() || null,
                      status: "PENDING",
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    throw new Error(data?.detail || `Failed to register case (${res.status})`);
                  }
                  setClerkCreatedCases((prev) => [data, ...prev]);
                  setSelectedCaseId(String(data.id ?? ""));
                  setClerkCaseTitle("");
                  setClerkDescription("");
                  setClerkFeedback({
                    ok: true,
                    message: `Case registered with auto-generated Case Number: ${data.case_number}`,
                  });
                } catch (err: unknown) {
                  setClerkFeedback({
                    ok: false,
                    message: err instanceof Error ? err.message : "Failed to register case",
                  });
                } finally {
                  setClerkSubmitting(false);
                }
              };

              return (
                <section className="space-y-6">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Registered Docket</div>
                      <div className="mt-1 text-xl font-bold text-slate-100">{portalCases.length}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">Total cases in registry</div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Case Numbering</div>
                      <div className="mt-1 text-sm font-semibold text-amber-300">Auto-Generated CNR</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">Collision-free unique ID</div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Scheduled Hearings</div>
                      <div className="mt-1 text-xl font-bold text-cyan-300">{portalHearings.length}</div>
                      <div className="mt-0.5 text-[11px] text-slate-400">Cause-list entries</div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Registry Desk</div>
                      <div className="mt-1 text-sm font-semibold text-slate-100">{username || "clerk"}</div>
                      <div className="mt-0.5 text-[11px] text-emerald-300">CLERK · Intake &amp; Filing</div>
                    </div>
                  </div>

                  <form
                    onSubmit={handleRegisterCase}
                    className="rounded-2xl border border-amber-400/25 bg-[#0a111f] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-semibold text-amber-200">
                          Register New Case (Court Intake)
                        </h2>
                        <p className="text-xs text-slate-400">
                          Enter FIR / chargesheet details. A unique Case Registration Number is assigned automatically upon submission.
                        </p>
                      </div>
                      <span className="rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 text-[11px] font-mono text-cyan-200">
                        Case No: AUTO (NG-{clerkCaseType === "CRIMINAL" ? "CRIM" : "CIV"}-{new Date().getFullYear()}-XXXX)
                      </span>
                    </div>

                    {clerkFeedback && (
                      <div
                        className={`rounded-lg border px-3 py-2 text-xs ${
                          clerkFeedback.ok
                            ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-200"
                            : "border-rose-400/40 bg-rose-500/10 text-rose-200"
                        }`}
                      >
                        {clerkFeedback.message}
                      </div>
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Case Title *</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g., State of Karnataka vs. Arun Gowda"
                          value={clerkCaseTitle}
                          onChange={(e) => setClerkCaseTitle(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Case Type *</label>
                        <select
                          value={clerkCaseType}
                          onChange={(e) => setClerkCaseType(e.target.value as "CRIMINAL" | "CIVIL")}
                          className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                        >
                          <option value="CRIMINAL">CRIMINAL (Sessions / Magistrate)</option>
                          <option value="CIVIL">CIVIL (Original / Writ / Appeal)</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Offence / Subject Category</label>
                        <input
                          type="text"
                          placeholder="e.g., Sessions / Murder (Sec 103 BNS)"
                          value={clerkCategory}
                          onChange={(e) => setClerkCategory(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-slate-300 mb-1">Court Filing Date</label>
                        <input
                          type="date"
                          value={clerkFilingDate}
                          onChange={(e) => setClerkFilingDate(e.target.value)}
                          className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 mb-1">
                        FIR, Police Station &amp; Chargesheet Summary
                      </label>
                      <textarea
                        rows={3}
                        placeholder="e.g., FIR No. 114/2026 registered at Electronic City PS by Inspector Vikram Kulkarni on complaint of Ramesh Rao. Accused Arun Gowda arrested and remanded; chargesheet filed with post-mortem & forensic exhibits."
                        value={clerkDescription}
                        onChange={(e) => setClerkDescription(e.target.value)}
                        className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-3">
                      <button
                        type="submit"
                        disabled={clerkSubmitting}
                        className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                      >
                        {clerkSubmitting ? "Registering Case..." : "Register Case & Generate Number"}
                      </button>
                    </div>
                  </form>

                  <div className="rounded-2xl border border-slate-800 bg-[#0a111f] p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-100">Recently Registered Cases</h3>
                    {portalCases.length === 0 ? (
                      <p className="text-xs text-slate-400">No cases registered yet. Submit the intake form above to create the first record.</p>
                    ) : (
                      <div className="space-y-2">
                        {portalCases.slice(0, 8).map((c, idx) => {
                          const cid = String(c.case_id ?? c.id ?? idx);
                          return (
                            <div
                              key={cid}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#060b16] p-3 text-xs"
                            >
                              <div>
                                <div className="font-mono text-[11px] text-amber-300">
                                  {String(c.case_number ?? "AUTO-ID")} · {String(c.case_type ?? "CRIMINAL")}
                                </div>
                                <div className="font-semibold text-slate-100 mt-0.5">
                                  {String(c.title ?? "Untitled Case")}
                                </div>
                                {Boolean(c.description) && (
                                  <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">
                                    {String(c.description)}
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="rounded-full border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-200">
                                  {String(c.status ?? "PENDING")}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedCaseId(cid);
                                    setActiveNav("case-status");
                                  }}
                                  className="rounded-lg border border-cyan-400/40 px-2.5 py-1 text-[11px] text-cyan-200 hover:bg-cyan-500/10 cursor-pointer"
                                >
                                  Inspect Record
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </section>
              );
            })()}

            {activeNav === "dashboard" && normalizedRole !== "clerk" && (() => {
              const disposedCount = portalCases.filter((c) =>
                /dispos|closed|settled|decided/i.test(String(c.status ?? "")),
              ).length;
              const pendingCount = Math.max(0, portalCases.length - disposedCount);
              const nextEarliestHearing = portalHearings[0] ?? null;
              const earliestDisposal = portalCases
                .map((c) => c.estimated_disposal_date)
                .filter(Boolean)
                .sort()[0];

              return (
                <section className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h1 className="text-lg font-semibold">My Cases</h1>
                      <p className="text-xs text-slate-400">
                        Complete case overview, filing &amp; hearing status, counsel info, and disposal outlook.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Tracked Cases</div>
                      <div className="mt-1 text-xl font-bold text-slate-100 tabular-nums">
                        {portalCases.length}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {pendingCount} active/pending · {disposedCount} disposed
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Upcoming Hearings</div>
                      <div className="mt-1 text-xl font-bold text-cyan-300 tabular-nums">
                        {portalHearings.length}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {nextEarliestHearing
                          ? `Next: ${formatIndianDate(nextEarliestHearing.hearing_date)}`
                          : "No hearing date scheduled yet"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Earliest Est. Disposal</div>
                      <div className="mt-1 text-base font-semibold text-amber-200">
                        {earliestDisposal ? formatIndianDate(earliestDisposal) : "Pending projection"}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Based on current case pace
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Account &amp; Role</div>
                      <div className="mt-1 text-sm font-semibold text-slate-100">
                        {username || "Litigant User"}
                      </div>
                      <div className="mt-0.5 text-[11px] text-emerald-300">
                        {role || "LITIGANT"} · Tracked Access
                      </div>
                    </div>
                  </div>

                  {portalCases.length === 0 ? (
                    <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">
                      No cases are currently assigned to this account.
                    </p>
                  ) : (
                    <>
                      <div className="grid gap-4 md:grid-cols-2">
                        {portalCases.map((item, index) => {
                          const id = String(item.case_id ?? item.id ?? "");
                          const hearing = portalHearings.find(
                            (entry) => String(entry.case_id ?? "") === id,
                          );
                          const rem =
                            item.predicted_remaining_days ??
                            item.predicted_remaining_duration_days;
                          const isSelected = id && id === activePortalCaseId;
                          return (
                            <article
                              key={id || index}
                              onClick={() => {
                                if (id) setSelectedCaseId(id);
                              }}
                              className={`cursor-pointer rounded-xl border p-4 transition ${
                                isSelected
                                  ? "border-amber-400/50 bg-[#0d172a]"
                                  : "border-slate-800 bg-[#0a111f] hover:border-slate-700"
                              }`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-mono text-cyan-300">
                                  {item.case_number != null
                                    ? String(item.case_number)
                                    : formatCNR(id)}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {item.case_type && (
                                    <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] text-slate-300">
                                      {String(item.case_type)}
                                    </span>
                                  )}
                                  <span className="rounded border border-amber-400/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                                    {String(item.status ?? item.final_priority ?? "PENDING")}
                                  </span>
                                </div>
                              </div>

                              <h2 className="mt-1.5 text-base font-semibold text-slate-100">
                                {getReadableCaseName(item, "Case details")}
                              </h2>

                              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                                {item.description
                                  ? String(item.description)
                                  : `Tracked ${String(item.case_type ?? "legal")} proceeding (${String(
                                      item.status ?? "PENDING",
                                    )}) filed on ${formatIndianDate(item.filing_date)}.`}
                              </p>

                              <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                                <div>
                                  <span className="text-slate-500 block text-[11px]">Category</span>
                                  <span className="text-slate-200">
                                    {item.category ? String(item.category) : "General Filing"}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block text-[11px]">Filing Date</span>
                                  <span className="text-slate-200">
                                    {formatIndianDate(item.filing_date)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block text-[11px]">Next Hearing</span>
                                  <span className="text-slate-200">
                                    {hearing
                                      ? `${formatIndianDate(hearing.hearing_date)}${
                                          hearing.courtroom_name
                                            ? ` (${String(hearing.courtroom_name)})`
                                            : ""
                                        }`
                                      : formatIndianDate(item.next_hearing_date)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block text-[11px]">Est. Disposal</span>
                                  <span className="text-amber-200">
                                    {item.estimated_disposal_date
                                      ? formatIndianDate(item.estimated_disposal_date)
                                      : "Pending"}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block text-[11px]">Assigned Counsel</span>
                                  <span className="text-slate-200">
                                    {item.assigned_lawyer_username
                                      ? String(item.assigned_lawyer_username)
                                      : (item.lawyer_id ? (normalizedRole === "lawyer" ? (username || "Assigned") : "Assigned Counsel") : "Not assigned yet")}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-500 block text-[11px]">Est. Remaining</span>
                                  <span className="text-slate-200">
                                    {rem != null ? `${String(rem)} days` : "Awaiting estimate"}
                                  </span>
                                </div>
                              </div>

                              <div className="mt-3.5 flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (id) setSelectedCaseId(id);
                                    setActiveNav("case-status");
                                  }}
                                  className="rounded-lg border border-cyan-400/40 px-2.5 py-1 text-xs text-cyan-200 hover:bg-cyan-500/10"
                                >
                                  Case Status &amp; Stage
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (id) setSelectedCaseId(id);
                                    setActiveNav("hearings");
                                  }}
                                  className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
                                >
                                  Upcoming Hearings
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (id) setSelectedCaseId(id);
                                    setActiveNav("timeline");
                                  }}
                                  className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-200 hover:bg-slate-800"
                                >
                                  Timeline Outlook
                                </button>
                                {normalizedRole === "lawyer" && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedCaseId(id);
                                      setActiveNav("documents");
                                      if (id) void onLoadCaseDocuments?.(id);
                                    }}
                                    className="rounded-lg border border-amber-400/40 px-3 py-1 text-xs text-amber-200"
                                  >
                                    Prepare documents
                                  </button>
                                )}
                              </div>
                            </article>
                          );
                        })}
                      </div>

                      {activePortalCase && (() => {
                        const fid = String(activePortalCase.case_id ?? activePortalCase.id ?? "");
                        const fHearing = portalHearings.find(
                          (h) => String(h.case_id ?? "") === fid,
                        );
                        const remDays =
                          activePortalCase.predicted_remaining_duration_days ??
                          activePortalCase.predicted_remaining_days;
                        const lowDays = activePortalCase.confidence_interval_lower_days;
                        const highDays = activePortalCase.confidence_interval_upper_days;

                        return (
                          <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-5 space-y-4 text-xs">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                              <div>
                                <span className="text-[11px] uppercase tracking-wider text-amber-300">
                                  Selected Case Complete Dossier
                                </span>
                                <h3 className="mt-0.5 text-base font-semibold text-slate-100">
                                  {getReadableCaseName(activePortalCase, "Case details")}
                                </h3>
                                <div className="mt-0.5 font-mono text-xs text-cyan-300">
                                  Case No / CNR:{" "}
                                  {activePortalCase.case_number != null
                                    ? String(activePortalCase.case_number)
                                    : formatCNR(fid)}
                                </div>
                              </div>
                              <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-200">
                                Status: {String(activePortalCase.status ?? activePortalCase.final_priority ?? "PENDING")}
                              </span>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                <div className="text-slate-400">Case Type</div>
                                <div className="mt-1 font-medium text-slate-100">
                                  {String(activePortalCase.case_type ?? "General")}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                <div className="text-slate-400">Subject Category</div>
                                <div className="mt-1 font-medium text-slate-100">
                                  {activePortalCase.category ? String(activePortalCase.category) : "General Filing"}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                <div className="text-slate-400">Filing Date</div>
                                <div className="mt-1 font-medium text-slate-100">
                                  {formatIndianDate(activePortalCase.filing_date)}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                <div className="text-slate-400">Last Updated (IST)</div>
                                <div className="mt-1 font-medium text-slate-100">
                                  {activePortalCase.updated_at
                                    ? formatIndianDateTimeIST(activePortalCase.updated_at)
                                    : "—"}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                <div className="text-slate-400">Assigned Counsel</div>
                                <div className="mt-1 font-medium text-slate-100">
                                  {activePortalCase.assigned_lawyer_username
                                    ? String(activePortalCase.assigned_lawyer_username)
                                    : (activePortalCase.lawyer_id ? (normalizedRole === "lawyer" ? (username || "Assigned") : "Assigned Counsel") : "Not assigned yet")}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                <div className="text-slate-400">Next Hearing &amp; Courtroom</div>
                                <div className="mt-1 font-medium text-slate-100">
                                  {fHearing
                                    ? `${formatIndianDate(fHearing.hearing_date)}${
                                        fHearing.courtroom_name ? ` · ${String(fHearing.courtroom_name)}` : ""
                                      }`
                                    : `${formatIndianDate(activePortalCase.next_hearing_date)} · None scheduled`}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                <div className="text-slate-400">Estimated Disposal Date</div>
                                <div className="mt-1 font-medium text-amber-200">
                                  {activePortalCase.estimated_disposal_date
                                    ? formatIndianDate(activePortalCase.estimated_disposal_date)
                                    : "Awaiting projection"}
                                </div>
                              </div>
                              <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                <div className="text-slate-400">Remaining &amp; Confidence</div>
                                <div className="mt-1 font-medium text-emerald-300">
                                  {remDays != null ? `${String(remDays)}d` : "—"}
                                  {lowDays != null || highDays != null
                                    ? ` (${String(lowDays ?? "—")}–${String(highDays ?? "—")}d)`
                                    : activePortalCase.confidence_level != null
                                      ? ` · Conf: ${String(activePortalCase.confidence_level)}`
                                      : ""}
                                </div>
                              </div>
                            </div>

                            <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                              <div className="text-slate-400">Case Summary / Filing Notes</div>
                              <p className="mt-1 leading-relaxed text-slate-200">
                                {activePortalCase.description
                                  ? String(activePortalCase.description)
                                  : "No additional case description has been recorded yet. Use the Case Status, Upcoming Hearings, or Timeline tabs on the left to inspect proceeding stages, court dates, and disposal projections."}
                              </p>
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  )}
                </section>
              );
            })()}

            {activeNav === "case-status" && (() => {
              const targetCase =
                portalCases.find(
                  (c) => String(c.case_id ?? c.id ?? "") === selectedCaseId,
                ) ??
                portalCases[0] ??
                null;
              const targetId = targetCase
                ? String(targetCase.case_id ?? targetCase.id ?? "")
                : "";
              const targetHearing = portalHearings.find(
                (h) => String(h.case_id ?? "") === targetId,
              );
              const statusRaw = String(
                targetCase?.status ?? targetCase?.final_priority ?? "PENDING",
              ).toUpperCase();

              const stageIdx =
                /DISPOS|CLOSED|SETTLED|DECIDED|JUDGMENT/.test(statusRaw)
                  ? 4
                  : /ORDER|ARGUMENT|FINAL/.test(statusRaw)
                    ? 3
                    : /HEARING|EVIDENCE|TRIAL|IN_PROGRESS|ACTIVE/.test(statusRaw)
                      ? 2
                      : /NOTICE|PLEADING|SERVICE|LISTED/.test(statusRaw)
                        ? 1
                        : 1;

              const stages = [
                {
                  title: "Filing & Registration",
                  detail: "Case record registered and assigned a case/CNR identifier.",
                },
                {
                  title: "Notice & Pleadings",
                  detail: "Initial scrutiny, party notices, and preliminary filings.",
                },
                {
                  title: "Hearings & Evidence",
                  detail: "Scheduled court hearings, submissions, and record review.",
                },
                {
                  title: "Arguments & Orders",
                  detail: "Final submissions and court orders under consideration.",
                },
                {
                  title: "Disposal / Judgment",
                  detail: "Matter decided, ordered, or disposed by the court.",
                },
              ];

              const statusExplanation =
                stageIdx === 4
                  ? "This case has reached disposal/judgment. Check final court orders and record status."
                  : stageIdx === 3
                    ? "The matter is at the arguments/orders stage. Watch for scheduled hearing or order dates."
                    : stageIdx === 2
                      ? "The case is actively progressing through hearings/proceedings. Track upcoming hearing dates closely."
                      : "The case is registered and pending procedural progression/listing. Check Upcoming Hearings and Timeline for updates.";

              return (
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-lg font-semibold">Case Status</h1>
                      <p className="text-xs text-slate-400">
                        Current procedural standing, stage progress, and next steps for your case.
                      </p>
                    </div>
                    {portalCases.length > 1 && (
                      <select
                        aria-label="Select case for status"
                        value={targetId}
                        onChange={(e) => setSelectedCaseId(e.target.value)}
                        className="rounded-lg border border-slate-700 bg-[#0a111f] px-3 py-1.5 text-xs text-slate-200"
                      >
                        {portalCases.map((c, idx) => {
                          const cid = String(c.case_id ?? c.id ?? idx);
                          return (
                            <option key={cid} value={cid}>
                              {c.case_number ? String(c.case_number) : formatCNR(cid)} —{" "}
                              {getReadableCaseName(c, "Case")}
                            </option>
                          );
                        })}
                      </select>
                    )}
                  </div>

                  {!targetCase ? (
                    <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">
                      No case status records are available for this account.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-4 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                          <div>
                            <div className="font-mono text-xs text-cyan-300">
                              {targetCase.case_number != null
                                ? String(targetCase.case_number)
                                : formatCNR(targetId)}
                            </div>
                            <h2 className="mt-1 text-base font-semibold text-slate-100">
                              {getReadableCaseName(targetCase, "Case details")}
                            </h2>
                          </div>
                          <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200">
                            {statusRaw}
                          </span>
                        </div>

                        <p className="text-xs leading-relaxed text-slate-300">
                          {statusExplanation}
                        </p>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                          <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                            <div className="text-slate-400">Case Type &amp; Category</div>
                            <div className="mt-1 font-medium text-slate-100">
                              {String(targetCase.case_type ?? "General")}
                              {targetCase.category ? ` · ${String(targetCase.category)}` : ""}
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                            <div className="text-slate-400">Filing Date</div>
                            <div className="mt-1 font-medium text-slate-100">
                              {formatIndianDate(targetCase.filing_date)}
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                            <div className="text-slate-400">Next Hearing</div>
                            <div className="mt-1 font-medium text-slate-100">
                              {targetHearing
                                ? formatIndianDate(targetHearing.hearing_date)
                                : formatIndianDate(targetCase.next_hearing_date)}
                            </div>
                          </div>
                          <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                            <div className="text-slate-400">Est. Disposal</div>
                            <div className="mt-1 font-medium text-amber-200">
                              {targetCase.estimated_disposal_date
                                ? formatIndianDate(targetCase.estimated_disposal_date)
                                : "Pending"}
                            </div>
                          </div>
                        </div>
                      </div>

                      {normalizedRole === "clerk" && (() => {
                        const targetCid = String(targetCase.case_id ?? targetCase.id ?? "");
                        const lawyers = assignableUsers.filter(
                          (u) => String(u.role).toUpperCase() === "LAWYER"
                        );
                        const litigants = assignableUsers.filter(
                          (u) => String(u.role).toUpperCase() === "LITIGANT"
                        );
                        const currentLawyerId = assignLawyerId || String(targetCase.lawyer_id ?? "");
                        const currentLitigantId = assignLitigantId || String(targetCase.litigant_id ?? "");

                        const handleSaveAssignment = async () => {
                          if (!targetCid) return;
                          setAssignBusy(true);
                          setAssignMsg("");
                          try {
                            const token =
                              typeof window !== "undefined"
                                ? window.localStorage.getItem("nyayagati_token") ||
                                  window.localStorage.getItem("access_token") ||
                                  ""
                                : "";
                            const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
                            const res = await fetch(`${apiBase}/cases/${targetCid}`, {
                              method: "PUT",
                              headers: {
                                "Content-Type": "application/json",
                                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                              },
                              body: JSON.stringify({
                                lawyer_id: currentLawyerId || null,
                                litigant_id: currentLitigantId || null,
                              }),
                            });
                            const data = await res.json();
                            if (!res.ok) {
                              throw new Error(data?.detail || `Assignment failed (${res.status})`);
                            }
                            const assignment = {
                              lawyer_id: data.lawyer_id == null ? null : String(data.lawyer_id),
                              litigant_id: data.litigant_id == null ? null : String(data.litigant_id),
                            };
                            setPortalCaseAssignments((prev) => ({
                              ...prev,
                              [targetCid]: assignment,
                            }));
                            setAssignLawyerId(assignment.lawyer_id ?? "");
                            setAssignLitigantId(assignment.litigant_id ?? "");
                            setAssignMsg(
                              "Case assignment saved to PostgreSQL. Assigned Counsel and Litigant can now view this case on their dashboards."
                            );
                          } catch (err: unknown) {
                            setAssignMsg(
                              err instanceof Error ? err.message : "Could not update case assignment."
                            );
                          } finally {
                            setAssignBusy(false);
                          }
                        };

                        return (
                          <div className="rounded-xl border border-amber-400/30 bg-[#0a111f] p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="text-xs font-semibold uppercase tracking-wider text-amber-200">
                                  Assign Counsel &amp; Litigant
                                </div>
                                <p className="text-[11px] text-slate-400">
                                  Bind registered Counsel (LAWYER) and Party/Informant (LITIGANT) accounts to this docket so it routes exclusively to their dashboards.
                                </p>
                              </div>
                              <span className="rounded-full border border-slate-700 bg-[#060b16] px-2.5 py-0.5 text-[10px] text-slate-300">
                                PostgreSQL RBAC Link
                              </span>
                            </div>

                            {assignMsg && (
                              <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                                {assignMsg}
                              </div>
                            )}

                            <div className="grid gap-3 sm:grid-cols-2 text-xs">
                              <div>
                                <label className="block text-slate-300 mb-1">
                                  Assigned Counsel / Prosecutor (LAWYER)
                                </label>
                                <select
                                  value={currentLawyerId}
                                  onChange={(e) => setAssignLawyerId(e.target.value)}
                                  className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-slate-100"
                                >
                                  <option value="">-- Unassigned --</option>
                                  {lawyers.map((u) => (
                                    <option key={u.id} value={u.id}>
                                      {u.username} (LAWYER · {u.id.slice(0, 8)})
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-slate-300 mb-1">
                                  Assigned Litigant / Informant (LITIGANT)
                                </label>
                                <select
                                  value={currentLitigantId}
                                  onChange={(e) => setAssignLitigantId(e.target.value)}
                                  className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-slate-100"
                                >
                                  <option value="">-- Unassigned --</option>
                                  {litigants.map((u) => (
                                    <option key={u.id} value={u.id}>
                                      {u.username} (LITIGANT · {u.id.slice(0, 8)})
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            <div className="flex justify-end">
                              <button
                                type="button"
                                disabled={assignBusy}
                                onClick={() => void handleSaveAssignment()}
                                className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 disabled:opacity-60 cursor-pointer"
                              >
                                {assignBusy ? "Saving Assignment..." : "Save Counsel & Litigant Assignment"}
                              </button>
                            </div>
                          </div>
                        );
                      })()}

                      <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-4 space-y-3">
                        <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                          Procedural Stage Progress
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-5 text-xs">
                          {stages.map((st, idx) => {
                            const isDone = idx < stageIdx;
                            const isCurrent = idx === stageIdx;
                            return (
                              <div
                                key={st.title}
                                className={`rounded-lg border p-3 ${
                                  isCurrent
                                    ? "border-amber-400/50 bg-amber-500/15 text-amber-100"
                                    : isDone
                                      ? "border-emerald-500/35 bg-emerald-950/25 text-emerald-200"
                                      : "border-slate-800 bg-[#060b16] text-slate-400"
                                }`}
                              >
                                <div className="text-[10px] font-semibold uppercase tracking-wider">
                                  {isCurrent
                                    ? "Current Stage"
                                    : isDone
                                      ? "Completed"
                                      : `Step ${idx + 1}`}
                                </div>
                                <div className="mt-1 font-semibold">{st.title}</div>
                                <p className="mt-1 text-[11px] leading-snug opacity-85">
                                  {st.detail}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </section>
              );
            })()}

              {activeNav === "timeline" && (() => {
                const casesWithDisposal = portalCases.filter((c) => c.estimated_disposal_date != null);
                const remainingValues = portalCases
                  .map((c) => Number(c.predicted_remaining_duration_days ?? c.predicted_remaining_days))
                  .filter((n) => Number.isFinite(n) && n >= 0);
                const minRemaining = remainingValues.length ? Math.min(...remainingValues) : null;
                const maxRemaining = remainingValues.length ? Math.max(...remainingValues) : null;

                return (
                  <section className="space-y-4">
                    <div>
                      <h1 className="text-lg font-semibold">Expected Resolution Timeline</h1>
                      <p className="text-xs text-slate-400">
                        Estimated disposal dates, remaining duration projections, confidence bounds, and milestone timeline for your cases.
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                      <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                        <div className="text-slate-400">Cases with Timeline Data</div>
                        <div className="mt-1 text-xl font-bold text-cyan-300 tabular-nums">
                          {casesWithDisposal.length} / {portalCases.length}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          Disposal projections available
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                        <div className="text-slate-400">Est. Remaining Window</div>
                        <div className="mt-1 text-base font-semibold text-amber-200">
                          {minRemaining !== null && maxRemaining !== null
                            ? minRemaining === maxRemaining
                              ? `${minRemaining} days`
                              : `${minRemaining}–${maxRemaining} days`
                            : "Pending projection"}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          Predicted remaining duration
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                        <div className="text-slate-400">Earliest Est. Disposal</div>
                        <div className="mt-1 text-base font-semibold text-emerald-300">
                          {casesWithDisposal.length
                            ? formatIndianDate(
                                [...casesWithDisposal]
                                  .map((c) => String(c.estimated_disposal_date))
                                  .sort()[0],
                              )
                            : "Awaiting schedule"}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          Subject to court listing &amp; adjournments
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                        <div className="text-slate-400">Upcoming Hearings</div>
                        <div className="mt-1 text-xl font-bold text-slate-100 tabular-nums">
                          {portalHearings.length}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">
                          Active scheduled dates
                        </div>
                      </div>
                    </div>

                    {portalCases.length === 0 ? (
                      <p className="rounded-lg border border-slate-800 p-4 text-sm text-slate-400">
                        No cases or timeline estimates are available for this account.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {portalCases.map((item, idx) => {
                          const id = String(item.case_id ?? item.id ?? idx);
                          const rem =
                            item.predicted_remaining_duration_days ??
                            item.predicted_remaining_days;
                          const low = item.confidence_interval_lower_days;
                          const high = item.confidence_interval_upper_days;
                          const conf = item.confidence_level;
                          const hearing = portalHearings.find(
                            (h) => String(h.case_id ?? "") === id,
                          );

                          return (
                            <article
                              key={id}
                              className="rounded-xl border border-slate-800 bg-[#0a111f] p-4 space-y-3 text-xs"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-2.5">
                                <div>
                                  <div className="font-mono text-cyan-300">
                                    {item.case_number ? String(item.case_number) : formatCNR(id)}
                                  </div>
                                  <h2 className="mt-0.5 text-sm font-semibold text-slate-100">
                                    {getReadableCaseName(item, "Tracked Case")}
                                  </h2>
                                </div>
                                <span className="rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-medium text-amber-200">
                                  {item.estimated_disposal_date
                                    ? `Est. Disposal: ${formatIndianDate(item.estimated_disposal_date)}`
                                    : `Status: ${String(item.status ?? "PENDING")}`}
                                </span>
                              </div>

                              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                  <div className="text-slate-400">Filing Date</div>
                                  <div className="mt-1 font-medium text-slate-100">
                                    {formatIndianDate(item.filing_date)}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                  <div className="text-slate-400">Predicted Remaining</div>
                                  <div className="mt-1 font-medium text-amber-200">
                                    {rem != null ? `${String(rem)} days` : "Pending projection"}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                  <div className="text-slate-400">Confidence Range</div>
                                  <div className="mt-1 font-medium text-slate-100">
                                    {low != null || high != null
                                      ? `${String(low ?? "—")} – ${String(high ?? "—")} days`
                                      : "Not available yet"}
                                  </div>
                                </div>
                                <div className="rounded-lg border border-slate-800 bg-[#060b16] p-3">
                                  <div className="text-slate-400">Confidence Level &amp; Hearing</div>
                                  <div className="mt-1 font-medium text-emerald-300">
                                    {conf != null ? `${String(conf)}` : "Standard"}
                                    {hearing ? ` · Next: ${formatIndianDate(hearing.hearing_date)}` : ""}
                                  </div>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#060b16] px-3 py-2 text-[11px] text-slate-300">
                                <span>
                                  Milestone 1: Filed ({formatIndianDate(item.filing_date)})
                                </span>
                                <span>→</span>
                                <span>
                                  Milestone 2: Current Status ({String(item.status ?? "PENDING")})
                                </span>
                                <span>→</span>
                                <span className="text-amber-200">
                                  Milestone 3: Target Disposal (
                                  {item.estimated_disposal_date
                                    ? formatIndianDate(item.estimated_disposal_date)
                                    : "Awaiting projection"}
                                  )
                                </span>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })()}

            {activeNav === "documents" && normalizedRole === "clerk" && (() => {
          const targetCaseObj =
            portalCases.find((c) => String(c.case_id ?? c.id ?? "") === (clerkDocCaseId || selectedCaseId)) ??
            portalCases[0] ??
            null;
          const targetCid = String(targetCaseObj?.case_id ?? targetCaseObj?.id ?? clerkDocCaseId ?? "");
          const caseDocs = clerkDocsByCase[targetCid] ?? [];

          const loadCaseDocuments = async (cid: string) => {
            if (!cid || !/^[0-9a-fA-F-]{36}$/.test(cid)) return;
            try {
              const token =
                typeof window !== "undefined"
                  ? window.localStorage.getItem("nyayagati_token") ||
                    window.localStorage.getItem("access_token") ||
                    ""
                  : "";
              const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
              const res = await fetch(`${apiBase}/documents/case/${cid}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
              });
              if (res.ok) {
                const rows = await res.json();
                if (Array.isArray(rows)) {
                  setClerkDocsByCase((prev) => ({
                    ...prev,
                    [cid]: rows.map((r: Record<string, unknown>) => ({
                      id: String(r.id ?? ""),
                      docType: String(r.document_type ?? "EXHIBIT"),
                      title: String(r.filename ?? "Document"),
                      notes: String(r.file_path ?? ""),
                      createdAt: r.created_at
                        ? new Date(String(r.created_at)).toLocaleString()
                        : "Recorded",
                    })),
                  }));
                }
              }
            } catch {
              // ignore network error in UI list refresh
            }
          };

          const handleAttachEvidence = async (e: React.FormEvent) => {
            e.preventDefault();
            if (!targetCid) {
              setClerkDocMsg("Select a registered case first.");
              return;
            }
            if (!clerkDocTitle.trim()) {
              setClerkDocMsg("Choose a PDF file or type the exhibit filename.");
              return;
            }
            try {
              const token =
                typeof window !== "undefined"
                  ? window.localStorage.getItem("nyayagati_token") ||
                    window.localStorage.getItem("access_token") ||
                    ""
                  : "";
              const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
              const cleanFilename = clerkDocTitle
                .trim()
                .replace(/[—–]/g, "_")
                .replace(/[^a-zA-Z0-9._-]+/g, "_")
                .replace(/_+/g, "_")
                .replace(/^_+|_(?=\.[^.]+$)/g, "");
              const safePath = `registry/${targetCid}/${cleanFilename || "exhibit.pdf"}`;
              const res = await fetch(`${apiBase}/documents`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: JSON.stringify({
                  case_id: targetCid,
                  filename: clerkDocTitle.trim(),
                  document_type: clerkDocType,
                  content_type: "application/pdf",
                  file_path: safePath,
                }),
              });
              const data = await res.json();
              if (!res.ok) {
                throw new Error(data?.detail || `Failed to save document (${res.status})`);
              }
              const entry = {
                id: String(data.id ?? Date.now()),
                docType: String(data.document_type ?? clerkDocType),
                title: String(data.filename ?? clerkDocTitle.trim()),
                notes: String(data.file_path ?? safePath),
                createdAt: new Date().toLocaleTimeString(),
              };
              setClerkDocsByCase((prev) => ({
                ...prev,
                [targetCid]: [entry, ...(prev[targetCid] ?? [])],
              }));
              setClerkDocTitle("");
              setClerkDocNotes("");
              setClerkDocMsg(`Recorded exhibit: ${entry.docType} — "${entry.title}"`);
            } catch (err: unknown) {
              setClerkDocMsg(
                err instanceof Error ? err.message : "Could not record exhibit."
              );
            }
          };

          return (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-semibold">Evidence &amp; Registry Filings</h1>
                  <p className="text-xs text-slate-400">
                    Attach FIR copies, chargesheets, post-mortem reports, and forensic exhibits to the case file.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {portalCases.length > 0 && (
                    <select
                      aria-label="Select case for evidence filing"
                      value={targetCid}
                      onChange={(e) => {
                        setClerkDocCaseId(e.target.value);
                        void loadCaseDocuments(e.target.value);
                      }}
                      className="rounded-lg border border-slate-700 bg-[#0a111f] px-3 py-1.5 text-xs text-slate-100"
                    >
                      {portalCases.map((c, idx) => {
                        const cid = String(c.case_id ?? c.id ?? idx);
                        return (
                          <option key={cid} value={cid}>
                            {formatCaseNumberForDisplay(c.case_number, c.case_type, c.title, c.description)} — {String(c.title ?? "Untitled")}
                          </option>
                        );
                      })}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={() => void loadCaseDocuments(targetCid)}
                    className="rounded-lg border border-cyan-400/40 px-2.5 py-1.5 text-xs text-cyan-200 hover:bg-cyan-500/10 cursor-pointer"
                  >
                    Sync Records
                  </button>
                </div>
              </div>

              <form
                onSubmit={handleAttachEvidence}
                className="rounded-2xl border border-amber-400/25 bg-[#0a111f] p-5 space-y-4"
              >
                <h2 className="text-sm font-semibold text-amber-200">
                  Attach Case Exhibit / Document
                </h2>

                {clerkDocMsg && (
                  <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
                    {clerkDocMsg}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Filing / Exhibit Type *</label>
                    <select
                      value={clerkDocType}
                      onChange={(e) => setClerkDocType(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100"
                    >
                      <option value="FIR_COPY">FIR Copy</option>
                      <option value="POST_MORTEM">Post-Mortem / Medical Report</option>
                      <option value="FORENSIC_LAB">FSL / Forensic Evidence Report</option>
                      <option value="CHARGESHEET">Chargesheet (Sec 193 BNSS)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Select PDF File</label>
                    <input
                      type="file"
                      accept=".pdf,.html,.txt"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const cleaned = f.name
                            .replace(/[—–]/g, "_")
                            .replace(/[^a-zA-Z0-9._-]+/g, "_")
                            .replace(/_+/g, "_")
                            .replace(/^_+|_(?=\.[^.]+$)/g, "");
                          setClerkDocTitle(cleaned || f.name);
                        }
                      }}
                      className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-2.5 py-1.5 text-xs text-slate-300"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 mb-1">Document / Exhibit Filename *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g., FIR_114_2026_ElectronicCityPS.pdf"
                      value={clerkDocTitle}
                      onChange={(e) => setClerkDocTitle(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-slate-300 mb-1">Seal / Chain-of-Custody Remarks</label>
                  <input
                    type="text"
                    placeholder="e.g., Submitted by Inspector Vikram Kulkarni"
                    value={clerkDocNotes}
                    onChange={(e) => setClerkDocNotes(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-[#060b16] px-3 py-2 text-xs text-slate-100"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-300 cursor-pointer"
                  >
                    Submit &amp; Record Exhibit
                  </button>
                </div>
              </form>

              <div className="rounded-2xl border border-slate-800 bg-[#0a111f] p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-100">
                  Verified Exhibits on Record ({caseDocs.length})
                </h3>
                {caseDocs.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No documents recorded yet for this case. Choose or type one of the four files above and click Submit &amp; Record Exhibit.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {caseDocs.map((d) => (
                      <div
                        key={d.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#060b16] p-3 text-xs"
                      >
                        <div>
                          <span className="rounded bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[10px] font-mono text-amber-200 mr-2">
                            {d.docType}
                          </span>
                          <span className="font-semibold text-slate-100">{d.title}</span>
                          {d.notes && <div className="text-[11px] text-slate-400 mt-1">{d.notes}</div>}
                        </div>
                        <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] text-emerald-200">
                          RECORDED · {d.createdAt}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          );
        })()}

            {(activeNav === "hearings" || activeNav === "scheduling") && (() => {
              const firstHearing = portalHearings[0] ?? null;
              const caseTitleById = new Map<string, string>();
              for (const c of portalCases) {
                const cid = String(c.case_id ?? c.id ?? "");
                if (cid) caseTitleById.set(cid, getReadableCaseName(c, "Tracked Case"));
              }

              return (
                <section className="space-y-4">
                  <div>
                    <h1 className="text-lg font-semibold">Upcoming Hearings</h1>
                    <p className="text-xs text-slate-400">
                      Scheduled court dates, IST timings, courtroom/bench assignments, and hearing status for your cases.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Scheduled Hearings</div>
                      <div className="mt-1 text-xl font-bold text-cyan-300 tabular-nums">
                        {portalHearings.length}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Active &amp; non-cancelled listings
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Next Hearing Date</div>
                      <div className="mt-1 text-base font-semibold text-amber-200">
                        {firstHearing ? formatIndianDate(firstHearing.hearing_date) : "Not scheduled yet"}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {firstHearing?.scheduled_start
                          ? formatIndianDateTimeIST(firstHearing.scheduled_start)
                          : "Awaiting court listing"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Courtroom / Bench</div>
                      <div className="mt-1 text-sm font-semibold text-slate-100">
                        {firstHearing?.courtroom_name ? String(firstHearing.courtroom_name) : "—"}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        {firstHearing?.judge_username ? `Judge: ${String(firstHearing.judge_username)}` : "Bench assigned upon listing"}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-3.5">
                      <div className="text-slate-400">Tracked Cases</div>
                      <div className="mt-1 text-xl font-bold text-slate-100 tabular-nums">
                        {portalCases.length}
                      </div>
                      <div className="mt-0.5 text-[11px] text-slate-400">
                        Linked to {username || "your account"}
                      </div>
                    </div>
                  </div>

                  {portalHearings.length === 0 ? (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-4 text-xs space-y-1.5">
                        <div className="text-sm font-semibold text-amber-200">
                          No upcoming hearings are scheduled yet
                        </div>
                        <p className="text-slate-300 leading-relaxed">
                          There are currently no future hearing dates listed for your tracked cases. Once a hearing is scheduled or allocated in the court schedule, its date, IST time, courtroom, and presiding bench will appear here automatically.
                        </p>
                      </div>

                      {portalCases.length > 0 && (
                        <div className="rounded-xl border border-slate-800 bg-[#0a111f] p-4 space-y-3 text-xs">
                          <div className="font-semibold uppercase tracking-wider text-slate-300">
                            Tracked Cases Awaiting Hearing Dates
                          </div>
                          <div className="space-y-2">
                            {portalCases.map((c, idx) => {
                              const cid = String(c.case_id ?? c.id ?? idx);
                              return (
                                <div
                                  key={cid}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#060b16] p-3"
                                >
                                  <div>
                                    <div className="font-mono text-cyan-300">
                                      {c.case_number ? String(c.case_number) : formatCNR(cid)}
                                    </div>
                                    <div className="font-semibold text-slate-100">
                                      {getReadableCaseName(c, "Case details")}
                                    </div>
                                    <div className="text-[11px] text-slate-400">
                                      Filed: {formatIndianDate(c.filing_date)} · Type: {String(c.case_type ?? "General")}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <span className="rounded border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
                                      {String(c.status ?? "PENDING")}
                                    </span>
                                    <div className="mt-1 text-[11px] text-slate-400">
                                      Hearing: Not scheduled
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {portalHearings.map((hearing, index) => {
                        const hid = String(hearing.hearing_id ?? hearing.id ?? index);
                        const linkedCaseTitle =
                          caseTitleById.get(String(hearing.case_id ?? "")) ?? "Tracked Case";
                        return (
                          <article
                            key={hid}
                            className="rounded-xl border border-slate-800 bg-[#0a111f] p-4 text-xs space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <span className="font-mono text-cyan-300">
                                  {hearing.case_number != null ? String(hearing.case_number) : "Case"}
                                </span>
                                <h2 className="text-sm font-semibold text-slate-100">
                                  {linkedCaseTitle}
                                </h2>
                              </div>
                              <span className="rounded border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] text-cyan-200">
                                {hearing.status ? String(hearing.status) : "SCHEDULED"}
                              </span>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 text-slate-300 pt-1">
                              <div>
                                <span className="text-slate-500 block text-[11px]">Hearing Date</span>
                                {formatIndianDate(hearing.hearing_date)}
                              </div>
                              <div>
                                <span className="text-slate-500 block text-[11px]">Scheduled Time (IST)</span>
                                {hearing.scheduled_start
                                  ? formatIndianDateTimeIST(hearing.scheduled_start)
                                  : "To be announced"}
                              </div>
                              <div>
                                <span className="text-slate-500 block text-[11px]">Courtroom &amp; Duration</span>
                                {hearing.courtroom_name ? String(hearing.courtroom_name) : "Courtroom TBD"}
                                {hearing.duration_minutes ? ` · ${String(hearing.duration_minutes)} mins` : ""}
                              </div>
                              <div>
                                <span className="text-slate-500 block text-[11px]">Type &amp; Bench</span>
                                {hearing.hearing_type ? String(hearing.hearing_type) : "Proceeding"}
                                {hearing.judge_username ? ` · ${String(hearing.judge_username)}` : ""}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })()}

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

  if (!isCommandRole && !isLawyer && !/lawyer|advocate|counsel/i.test(String(role || ""))) {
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
                    {formatIndianNumber(isLawyer ? lawyerMyCasesCount : totalCasesCount)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {isLawyer ? "My Cases" : "Total Cases"}
                  </div>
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
                    {formatIndianNumber(isLawyer ? lawyerActiveTrialsCount : pendingCount)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {isLawyer ? "Active Trials" : "Pending Cases"}
                  </div>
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
                    {formatIndianNumber(isLawyer ? lawyerCompletedCount : disposedCount)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {isLawyer ? "Completed" : "Disposed"}
                  </div>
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
                    {formatIndianNumber(isLawyer ? lawyerUrgentHearingsCount : highRiskCount)}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    {isLawyer ? "Urgent Hearings" : "High Risk Cases"}
                  </div>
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
                    <div className="font-semibold text-rose-300">
                      {isLawyer ? "▲ Early Warning & Adjournment Alert" : "▲ Case Aging Alert"}
                    </div>
                    <p className="text-slate-300 text-[11px] mt-0.5 leading-snug">
                      {isLawyer
                        ? earlyWarning?.summary || "BHC-2023-15432 — Hearing scheduled in 3 days"
                        : earlyWarning?.summary || "BHC-2023-15432 has been pending for 728+ days."}
                    </p>
                  </div>

                  <div
                      onClick={() => isLawyer && handleNavClick("explain")}
                      className={`rounded-xl bg-emerald-950/35 border border-emerald-500/25 p-2.5 backdrop-blur-[1px] ${
                        isLawyer ? "cursor-pointer hover:border-emerald-400/50 transition" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-emerald-300">
                          {isLawyer ? "↗ Frivolous & Merit Screening" : "↗ Disposal Rate Improved"}
                        </span>
                        {isLawyer && (
                          <span className="text-[10px] font-mono text-emerald-200/90">
                            {meritScreeningSummary.focusStatus}
                          </span>
                        )}
                      </div>
                      <p className="text-slate-300 text-[11px] mt-0.5 leading-snug">
                        {isLawyer
                          ? meritScreeningSummary.detail
                          : "↑ 12.4% compared to last quarter"}
                      </p>
                    </div>
              </div>

                </div>

              {isLawyer ? (
                <div className="command-schedule rounded-2xl border border-slate-800/80 bg-gradient-to-br from-[#0c1424]/95 to-[#070c17]/95 p-4 flex-1 flex flex-col justify-center shadow-lg">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-slate-100">My Schedule</span>
                    <button
                      type="button"
                      onClick={() => handleNavClick("scheduling")}
                      className="text-[11px] text-amber-300/90 hover:underline cursor-pointer"
                    >
                      View All →
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {lawyerScheduleItems.map((item) => (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleNavClick("scheduling")}
                        className="rounded-xl bg-[#09101d] hover:bg-slate-900 border border-slate-800/90 px-2.5 py-3 text-left text-[11px] font-medium text-amber-200/95 transition cursor-pointer"
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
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
              )}
            </div>
          </section>

          {/* Bottom Row */}
          <section className="command-bottom-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4">
            {normalizedRole !== "judge" && (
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
            )}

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
                    <span className="font-mono text-slate-200">{priorityPctSplit.low}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      Medium
                    </span>
                    <span className="font-mono text-slate-200">{priorityPctSplit.medium}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      High
                    </span>
                    <span className="font-mono text-slate-200">{priorityPctSplit.high}%</span>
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
