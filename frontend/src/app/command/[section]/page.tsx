"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import NyayaFunctionalPages from "@/components/NyayaFunctionalPages";
import { formatIndianDateTimeIST } from "@/lib/indianFormat";

const API_BASE = "http://localhost:8000";
const ROLE_ALLOWED_SECTIONS: Record<string, string[]> = {
  JUDGE: [
    "dashboard",
    "intelligence",
    "analytics",
    "prioritization",
    "timeline",
    "scheduling",
    "warnings",
    "fairness",
    "explain",
    "notifications",
    "settings",
  ],
  ADMIN: [
    "dashboard",
    "intelligence",
    "analytics",
    "prioritization",
    "timeline",
    "scheduling",
    "warnings",
    "fairness",
    "explain",
    "notifications",
    "settings",
  ],
  CLERK: [
    "dashboard",
    "intelligence",
    "timeline",
    "scheduling",
    "documents",
    "notifications",
    "settings",
  ],
  REGISTRAR: [
    "dashboard",
    "intelligence",
    "analytics",
    "prioritization",
    "timeline",
    "scheduling",
    "warnings",
    "fairness",
    "explain",
    "notifications",
    "settings",
  ],
  LAWYER: ["dashboard", "intelligence", "timeline", "scheduling", "documents", "explain"],
  LITIGANT: ["dashboard", "timeline"],
};

function CommandSectionContent() {
  const params = useParams<{ section: string }>();
  const router = useRouter();
  const section = String(params?.section || "dashboard");

  const [role, setRole] = useState<string | null>(null);
  const [username, setUsername] = useState<string>("Surakshith");
  const [authLoading, setAuthLoading] = useState(true);
  const [cases, setCases] = useState<any[]>([]);
  const [petitions, setPetitions] = useState<any[]>([]);
  const [workflowQueue, setWorkflowQueue] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [selectedCase, setSelectedCase] = useState<any | null>(null);
  const [judgeAnalytics, setJudgeAnalytics] = useState<any | null>(null);
  const [headerTimeIST, setHeaderTimeIST] = useState<string>("03 Dec 2026, 11:03 am IST");
  useEffect(() => {
    setHeaderTimeIST(formatIndianDateTimeIST(new Date()));
    const id = window.setInterval(() => {
      setHeaderTimeIST(formatIndianDateTimeIST(new Date()));
    }, 30000);
    return () => window.clearInterval(id);
  }, []);
  const [earlyWarning, setEarlyWarning] = useState<any | null>(null);
  const [fairnessResult, setFairnessResult] = useState<any | null>(null);
  const [timelineResult, setTimelineResult] = useState<any | null>(null);
  const [scheduleResult, setScheduleResult] = useState<any | null>(null);
  const [explanationResult, setExplanationResult] = useState<any | null>(null);

  const authHeaders = (): Record<string, string> => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  useEffect(() => {
    let active = true;
    async function init() {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
      if (!token) {
        router.replace("/");
        setAuthLoading(false);
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      try {
        const meRes = await fetch(`${API_BASE}/auth/me`, { headers });
        if (!meRes.ok) {
          localStorage.removeItem("access_token");
          router.replace("/");
          return;
        }
        const me = await meRes.json();
        if (!active) return;
        const resolvedRole = String(me?.role ?? "").toUpperCase();
        setRole(resolvedRole);
        if (me?.username) setUsername(me.username);
        if (!ROLE_ALLOWED_SECTIONS[resolvedRole]?.includes(section)) {
          router.replace("/");
          return;
        }
      } catch {
        router.replace("/");
        return;
      } finally {
        if (active) setAuthLoading(false);
      }

      let loadedCases: any[] = [];
      try {
        const casesRes = await fetch(`${API_BASE}/cases/`, { headers });
        if (casesRes.ok && active) {
          const data = await casesRes.json();
          loadedCases = Array.isArray(data) ? data : data?.cases || [];
          setCases(loadedCases);
          if (loadedCases.length > 0) setSelectedCase(loadedCases[0]);
        }
      } catch {
        // Ignore if backend is stopped
      }

      try {
        const qRes = await fetch(`${API_BASE}/workflow/queue`, { headers });
        if (qRes.ok && active) {
          const qData = await qRes.json();
          const qList = Array.isArray(qData)
            ? qData
            : qData?.queue || qData?.cases || qData?.items || [];
          setWorkflowQueue(Array.isArray(qList) ? qList : []);
        }
      } catch {
        // Ignore if backend is stopped
      }

      try {
        const firstId = loadedCases.length > 0 ? loadedCases[0]?.id : null;
        if (firstId) {
          const pRes = await fetch(`${API_BASE}/petitions/case/${firstId}`, { headers });
          if (pRes.ok && active) {
            const pData = await pRes.json();
            const pList = Array.isArray(pData)
              ? pData
              : pData?.petitions || pData?.items || [];
            setPetitions(Array.isArray(pList) ? pList : []);
          }
        }
      } catch {
        // Ignore if backend is stopped
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [router, section]);

  if (authLoading || !role || !ROLE_ALLOWED_SECTIONS[role]?.includes(section)) {
    return (
      <div className="min-h-screen bg-[#04070e] text-slate-300 flex items-center justify-center text-sm">
        Checking portal access...
      </div>
    );
  }

  async function loadCaseDetails(caseId: string) {
    const res = await fetch(`${API_BASE}/cases/${caseId}`, { headers: authHeaders() });
    if (res.ok) {
      const detail = await res.json();
      setSelectedCase(detail);
    }
  }

  async function loadWorkflowQueue() {
    const res = await fetch(`${API_BASE}/workflow/queue`, { headers: authHeaders() });
    if (!res.ok) {
      throw new Error(`Workflow queue sync failed (${res.status})`);
    }
    const qData = await res.json();
    const qList = Array.isArray(qData)
      ? qData
      : qData?.queue || qData?.cases || qData?.items || [];
    const nextList = Array.isArray(qList) ? qList : [];
    if (nextList.length === 0 && workflowQueue.length > 0) {
      throw new Error(
        "Backend returned 0 prioritized queue records; keeping current queue items displayed."
      );
    }
    setWorkflowQueue(nextList);
  }

  async function loadCourtAnalytics() {
    const res = await fetch(`${API_BASE}/dashboard/judge`, { headers: authHeaders() });
    if (res.ok) {
      setJudgeAnalytics(await res.json());
    }
  }

  async function loadEarlyWarning(caseId: string) {
    const res = await fetch(`${API_BASE}/early-warning/cases/${caseId}`, {
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.detail || `Early warning failed (${res.status})`);
    }
    setEarlyWarning(data);
  }

  async function runFairnessAudit() {
    const res = await fetch(`${API_BASE}/fairness/audit`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      setFairnessResult(await res.json());
    }
  }

  async function predictTimeline(caseId: string) {
    const targetCase =
      cases.find((c) => String(c.id) === String(caseId)) ||
      (selectedCase && String(selectedCase.id) === String(caseId) ? selectedCase : null) ||
      cases[0] ||
      null;

    const resolvedId = String(targetCase?.id || caseId);
    const adjCount = Math.max(0, Number(targetCase?.adjournments ?? 0));
    const hearingCount = Math.max(
      0,
      Number(targetCase?.hearing_count ?? (adjCount > 0 ? adjCount + 1 : 1))
    );
    const caseAgeDays = targetCase?.filing_date
      ? Math.max(
          0,
          Math.round(
            (Date.now() - new Date(targetCase.filing_date).getTime()) / (1000 * 60 * 60 * 24)
          )
        )
      : 45;
    const daysSinceLastHearing = Math.max(
      0,
      Number(targetCase?.days_since_last_hearing ?? (hearingCount > 0 ? 14 : caseAgeDays))
    );

    const payload = {
      case_id: resolvedId,
      case_type: String(targetCase?.case_type || "CIVIL"),
      case_category: String(targetCase?.case_category || targetCase?.category || "General"),
      case_nature: String(targetCase?.case_nature || "Regular"),
      case_age_days: caseAgeDays,
      hearing_count_so_far: hearingCount,
      days_since_last_hearing: daysSinceLastHearing,
      has_hearings: hearingCount > 0 ? 1 : 0,
      snapshot_date: new Date().toISOString().slice(0, 10),
    };

    const res = await fetch(`${API_BASE}/timeline/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detailText = Array.isArray(data?.detail)
        ? data.detail
            .map((d: any) => {
              const field = Array.isArray(d?.loc) ? d.loc[d.loc.length - 1] : "";
              return field ? `${field}: ${d?.msg || "invalid"}` : d?.msg || JSON.stringify(d);
            })
            .join(" · ")
        : typeof data?.detail === "object" && data?.detail !== null
        ? JSON.stringify(data.detail)
        : data?.detail;
      throw new Error(detailText || `Timeline prediction failed (${res.status})`);
    }
    setTimelineResult(data);
  }

  async function proposeSchedule(caseId: string) {
    const payload = {
      start_date: new Date().toISOString().slice(0, 10),
      days: 7,
      duration_minutes: 30,
    };
    const res = await fetch(`${API_BASE}/scheduling/propose`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detailText = Array.isArray(data?.detail)
        ? data.detail
            .map((d: any) => {
              const field = Array.isArray(d?.loc) ? d.loc[d.loc.length - 1] : "";
              return field ? `${field}: ${d?.msg || "invalid"}` : d?.msg || JSON.stringify(d);
            })
            .join(" · ")
        : typeof data?.detail === "object" && data?.detail !== null
        ? JSON.stringify(data.detail)
        : data?.detail;
      throw new Error(detailText || `Schedule proposal failed (${res.status})`);
    }
    setScheduleResult({ ...data, _requestedCaseId: String(caseId) });
  }

  async function calculateExplanation(caseId: string) {
    const res = await fetch(`${API_BASE}/explanation/cases/${caseId}/decision`, {
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.detail || `Explain AI failed (${res.status})`);
    }
    setExplanationResult(data);
  }

  async function loadNotifications() {
    const res = await fetch(`${API_BASE}/notifications/`, { headers: authHeaders() });
    if (res.ok) {
      const nData = await res.json();
      setNotifications(Array.isArray(nData) ? nData : nData?.notifications || []);
    }
  }

  return (
    <div
      className="min-h-screen w-full text-slate-100 p-5 sm:p-8"
      style={{
        background:
          "radial-gradient(circle at 78% 12%, rgba(245, 158, 11, 0.08), transparent 36%), radial-gradient(circle at 45% 48%, rgba(14, 165, 233, 0.07), transparent 48%), #04070e",
      }}
    >
      <div className="max-w-7xl mx-auto space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Nyaya-Gati · Indian Judicial Command Center</span>
          <span className="font-mono text-cyan-300">{headerTimeIST}</span>
        </div>

        <NyayaFunctionalPages
        onNavigateSection={(targetSection: string) => router.push(`/command/${targetSection}`)}
          activeSection={section}
          role={role}
          username={username}
          cases={cases}
          petitions={petitions}
          workflowQueue={workflowQueue}
          notifications={notifications}
          selectedCase={selectedCase}
          judgeAnalytics={judgeAnalytics}
          earlyWarning={earlyWarning}
          fairnessResult={fairnessResult}
          timelineResult={timelineResult}
          scheduleResult={scheduleResult}
          explanationResult={explanationResult}
          onSelectCase={(c) => setSelectedCase(c)}
          onBackToOverview={() => router.push("/")}
          onOpenFullDesk={() => router.push("/command/scheduling")}
          onLoadCaseDetails={loadCaseDetails}
          onLoadWorkflowQueue={loadWorkflowQueue}
          onLoadCourtAnalytics={loadCourtAnalytics}
          onLoadEarlyWarning={loadEarlyWarning}
          onRunFairnessAudit={runFairnessAudit}
          onPredictTimeline={predictTimeline}
          onProposeSchedule={proposeSchedule}
          onCalculateExplanation={calculateExplanation}
          onLoadNotifications={loadNotifications}
        />
      </div>
    </div>
  );
}

export default function CommandSectionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[#04070e] text-slate-300 flex items-center justify-center text-xs font-mono">
          Loading Nyaya-Gati module...
        </div>
      }
    >
      <CommandSectionContent />
    </Suspense>
  );
}
