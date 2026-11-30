"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import NyayaFunctionalPages from "@/components/NyayaFunctionalPages";
import { formatIndianDateTimeIST } from "@/lib/indianFormat";

const API_BASE = "http://localhost:8000";

function CommandSectionContent() {
  const params = useParams<{ section: string }>();
  const router = useRouter();
  const section = String(params?.section || "intelligence");

  const [role, setRole] = useState<string | null>("JUDGE");
  const [username, setUsername] = useState<string>("Surakshith");
  const [cases, setCases] = useState<any[]>([]);
  const [petitions, setPetitions] = useState<any[]>([]);
  const [workflowQueue, setWorkflowQueue] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [selectedCase, setSelectedCase] = useState<any | null>(null);
  const [judgeAnalytics, setJudgeAnalytics] = useState<any | null>(null);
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
      const headers = authHeaders();
      try {
        const meRes = await fetch(`${API_BASE}/auth/me`, { headers });
        if (meRes.ok && active) {
          const me = await meRes.json();
          if (me?.role) setRole(me.role);
          if (me?.username) setUsername(me.username);
        }
      } catch {
        // Keep default judicial session context when offline
      }

      try {
        const casesRes = await fetch(`${API_BASE}/cases/`, { headers });
        if (casesRes.ok && active) {
          const data = await casesRes.json();
          const list = Array.isArray(data) ? data : data?.cases || [];
          setCases(list);
          if (list.length > 0) setSelectedCase(list[0]);
        }
      } catch {
        // Ignore if backend is stopped
      }

      try {
        const qRes = await fetch(`${API_BASE}/workflow/queue`, { headers });
        if (qRes.ok && active) {
          const qData = await qRes.json();
          setWorkflowQueue(Array.isArray(qData) ? qData : qData?.items || []);
        }
      } catch {
        // Ignore if backend is stopped
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  async function loadCaseDetails(caseId: string) {
    const res = await fetch(`${API_BASE}/cases/${caseId}`, { headers: authHeaders() });
    if (res.ok) {
      const detail = await res.json();
      setSelectedCase(detail);
    }
  }

  async function loadWorkflowQueue() {
    const res = await fetch(`${API_BASE}/workflow/queue`, { headers: authHeaders() });
    if (res.ok) {
      const qData = await res.json();
      setWorkflowQueue(Array.isArray(qData) ? qData : qData?.items || []);
    }
  }

  async function loadCourtAnalytics() {
    const res = await fetch(`${API_BASE}/dashboard/judge`, { headers: authHeaders() });
    if (res.ok) {
      setJudgeAnalytics(await res.json());
    }
  }

  async function loadEarlyWarning(caseId: string) {
    const res = await fetch(`${API_BASE}/cases/${caseId}/early-warning`, {
      headers: authHeaders(),
    });
    if (res.ok) {
      setEarlyWarning(await res.json());
    }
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
    const res = await fetch(`${API_BASE}/timeline/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ case_id: Number(caseId) || caseId }),
    });
    if (res.ok) {
      setTimelineResult(await res.json());
    }
  }

  async function proposeSchedule(caseId: string) {
    const res = await fetch(`${API_BASE}/scheduling/propose`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ case_id: Number(caseId) || caseId }),
    });
    if (res.ok) {
      setScheduleResult(await res.json());
    }
  }

  async function calculateExplanation(caseId: string) {
    const res = await fetch(`${API_BASE}/cases/${caseId}/explain`, {
      headers: authHeaders(),
    });
    if (res.ok) {
      setExplanationResult(await res.json());
    }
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
          <span className="font-mono text-cyan-300">{formatIndianDateTimeIST(new Date())}</span>
        </div>

        <NyayaFunctionalPages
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
          onOpenFullDesk={() => router.push("/")}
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
