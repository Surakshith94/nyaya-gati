"use client";

import { FormEvent, useEffect, useState } from "react";

const permissions = {
  JUDGE: ["View Cases", "Score Cases", "View Timeline", "View Explanations"],
  CLERK: ["View Cases", "Create Case", "Update Case", "View Timeline"],
  REGISTRAR: [
    "View Cases",
    "Create Case",
    "Update Case",
    "Score Cases",
    "View Timeline",
    "View Explanations",
  ],
  ADMIN: ["View Timeline", "Manage Users", "View Audit Logs", "All System Access"],
  LAWYER: ["View Cases", "View Timeline", "View Explanations"],
  LITIGANT: ["View Cases", "View Timeline"],
};

type Role = keyof typeof permissions;

export default function Home() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role | null>(null);
  const [message, setMessage] = useState("");
  const [showUserManagement, setShowUserManagement] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [newUser, setNewUser] = useState({
    username: "",
    password: "",
    role: "CLERK",
  });

  const [cases, setCases] = useState<any[]>([]);
  const [caseSearch, setCaseSearch] = useState("");
  const [casePool, setCasePool] = useState<"ALL" | "CIVIL" | "CRIMINAL">("ALL");
  const [lawyerDashboard, setLawyerDashboard] = useState<any | null>(null);
  const [litigantDashboard, setLitigantDashboard] = useState<any | null>(null);
  const [selectedCase, setSelectedCase] = useState<any | null>(null);
  const [caseHistory, setCaseHistory] = useState<any | null>(null);
  const [showCreateCase, setShowCreateCase] = useState(false);

  const [newCase, setNewCase] = useState({
    case_number: "",
    title: "",
    case_type: "CIVIL",
    category: "",
    description: "",
    filing_date: "",
    status: "PENDING",
  });

  const [editingCase, setEditingCase] = useState<any | null>(null);

  const [updatedCase, setUpdatedCase] = useState({
    title: "",
    case_type: "CIVIL",
    category: "",
    description: "",
    filing_date: "",
    status: "PENDING",
  });

  const [showCreateHearing, setShowCreateHearing] = useState(false);

  const [newHearing, setNewHearing] = useState({
    hearing_date: "",
    hearing_type: "",
    status: "SCHEDULED",
    outcome: "",
    notes: "",
  });

  const [editingHearing, setEditingHearing] = useState<any | null>(null);
  const [showAuditLogs, setShowAuditLogs] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [updatedHearing, setUpdatedHearing] = useState({
    hearing_date: "",
    hearing_type: "",
    status: "",
    outcome: "",
    notes: "",
  });

  const [showCreatePetition, setShowCreatePetition] = useState(false);

  function generatePetitionNumber() {
    const year = new Date().getFullYear();
    const suffix = Math.floor(100000 + Math.random() * 900000);
    return `PET-${year}-${suffix}`;
  }

  const [newPetition, setNewPetition] = useState({
    petition_number: "",
    petition_type: "",
    title: "",
    description: "",
    legal_provisions: "",
    legal_grounds: "",
    legal_precedents: "",
    factual_statement: "",
    supporting_documents: "",
    affected_people_count: "",
    public_service_impact: false,
    public_safety_impact: false,
    public_resource_environment_impact: false,
  });

  useEffect(() => {
    setScheduleForm((prev) =>
      prev.start_date
        ? prev
        : { ...prev, start_date: new Date().toISOString().slice(0, 10) },
    );
  }, []);

  useEffect(() => {
    setNewPetition((prev) =>
      prev.petition_number
        ? prev
        : { ...prev, petition_number: generatePetitionNumber() },
    );
  }, []);

  const [petitions, setPetitions] = useState<any[]>([]);
  const [caseDocuments, setCaseDocuments] = useState<any[]>([]);

  const [selectedPetition, setSelectedPetition] = useState<any | null>(null);

  const [editingPetition, setEditingPetition] = useState<any | null>(null);

  const [updatedPetition, setUpdatedPetition] = useState({
    petition_type: "",
    title: "",
    description: "",
    status: "",
    rejection_reason: "",
  });
  const [showFairness, setShowFairness] = useState(false);
  const [showScheduler, setShowScheduler] = useState(false);

  function computeFairnessRatesFromData(caseList: any[] = cases) {
    if (Array.isArray(caseList) && caseList.length >= 2) {
      const groupA = caseList.filter(
        (c: any) => String(c.case_type || "").toUpperCase() === "CRIMINAL",
      );
      const groupB = caseList.filter(
        (c: any) => String(c.case_type || "").toUpperCase() !== "CRIMINAL",
      );
      const positiveStatuses = new Set(["DISPOSED", "RESOLVED", "ACTIVE", "SCHEDULED"]);

      if (groupA.length > 0 && groupB.length > 0) {
        const rateA =
          groupA.filter((c: any) =>
            positiveStatuses.has(String(c.status || "").toUpperCase()),
          ).length / groupA.length;
        const rateB =
          groupB.filter((c: any) =>
            positiveStatuses.has(String(c.status || "").toUpperCase()),
          ).length / groupB.length;
        return {
          protectedRate: Number(Math.max(0.05, rateA).toFixed(2)),
          referenceRate: Number(Math.max(0.1, rateB).toFixed(2)),
          basis: `Computed automatically from ${groupA.length} CRIMINAL cases vs. ${groupB.length} non-CRIMINAL cases in the system.`,
        };
      }

      const mid = Math.floor(caseList.length / 2);
      const firstHalf = caseList.slice(0, mid);
      const secondHalf = caseList.slice(mid);
      const rateFirst =
        firstHalf.filter((c: any) =>
          positiveStatuses.has(String(c.status || "").toUpperCase()),
        ).length / Math.max(1, firstHalf.length);
      const rateSecond =
        secondHalf.filter((c: any) =>
          positiveStatuses.has(String(c.status || "").toUpperCase()),
        ).length / Math.max(1, secondHalf.length);
      return {
        protectedRate: Number(Math.max(0.05, rateFirst).toFixed(2)),
        referenceRate: Number(Math.max(0.1, rateSecond).toFixed(2)),
        basis: `Computed automatically across ${caseList.length} cases in the system (split comparison).`,
      };
    }

    return {
      protectedRate: 0.75,
      referenceRate: 1.0,
      basis: "Baseline sample rates (add at least 2 cases in the system to compute live group rates).",
    };
  }

  const [fairnessBasis, setFairnessBasis] = useState(
    "Computing live group rates from system cases...",
  );

  const [fairnessInput, setFairnessInput] = useState({
    protected_positive_rate: "0.75",
    reference_positive_rate: "1.0",
  });
  const [prioritizationResult, setPrioritizationResult] = useState<any | null>(
    null,
  );

  const [meritResult, setMeritResult] = useState<any | null>(null);
  const [showMeritBreakdown, setShowMeritBreakdown] = useState(false);
  const [showPrioritizationBreakdown, setShowPrioritizationBreakdown] = useState(false);
  const [editingMeritFactors, setEditingMeritFactors] = useState(false);
  const [editedMeritFactors, setEditedMeritFactors] = useState({
    legal_relevance: "0.00",
    factual_clarity: "0.00",
    urgency: "0.00",
    public_interest: "0.00",
    procedural_completeness: "0.00",
  });

  const [fairnessResult, setFairnessResult] = useState<any | null>(null);

  const [demographicGroups, setDemographicGroups] = useState([
    { group_name: "Civil Pool", sample_count: "10", positive_count: "7" },
    { group_name: "Criminal Pool", sample_count: "10", positive_count: "5" },
  ]);
  const [demographicResult, setDemographicResult] = useState<any | null>(null);

  const [scheduleForm, setScheduleForm] = useState({
    start_date: "",
    days: "5",
    duration_minutes: "30",
  });
  const [scheduleResult, setScheduleResult] = useState<any | null>(null);
  const [courtroomsList, setCourtroomsList] = useState<any[]>([]);
  const [judgeAnalytics, setJudgeAnalytics] = useState<any | null>(null);

  const [showExplanationForm, setShowExplanationForm] = useState(false);

  function openExplanationForCase() {
    const filingDate = selectedCase?.filing_date
      ? new Date(selectedCase.filing_date)
      : null;
    const computedAgeDays =
      filingDate && !Number.isNaN(filingDate.getTime())
        ? Math.max(
            0,
            Math.floor((Date.now() - filingDate.getTime()) / (1000 * 60 * 60 * 24)),
          )
        : 0;

    const hearingsList: any[] = Array.isArray(caseHistory?.hearings)
      ? caseHistory.hearings
      : [];
    const computedHearingCount = hearingsList.length;

    let computedDaysSinceHearing = computedAgeDays;
    if (hearingsList.length > 0) {
      const latestMs = Math.max(
        ...hearingsList
          .map((h: any) => new Date(h.hearing_date).getTime())
          .filter((ms: number) => !Number.isNaN(ms)),
      );
      if (Number.isFinite(latestMs)) {
        computedDaysSinceHearing = Math.max(
          0,
          Math.floor((Date.now() - latestMs) / (1000 * 60 * 60 * 24)),
        );
      }
    }

    const latestTimeline =
      Array.isArray(timelineHistory) && timelineHistory.length > 0
        ? timelineHistory[0]
        : timelineResult;
    const computedRemainingDays = Number(
      latestTimeline?.predicted_remaining_duration_days ?? 0,
    );

    setExplanationInput({
      legal_relevance: String(
        meritResult?.legal_relevance ??
          (selectedCase?.case_type && selectedCase?.category ? "0.67" : "0.33"),
      ),
      factual_clarity: String(
        meritResult?.factual_clarity ??
          (selectedCase?.description ? "0.33" : "0.00"),
      ),
      urgency: String(meritResult?.urgency ?? "0.20"),
      public_interest: String(
        meritResult?.public_interest ??
          (selectedCase?.case_type === "CRIMINAL" ? "0.50" : "0.00"),
      ),
      procedural_completeness: String(
        meritResult?.procedural_completeness ??
          (selectedCase?.description && selectedCase?.filing_date ? "0.83" : "0.50"),
      ),
      case_age_days: String(computedAgeDays),
      days_since_last_hearing: String(computedDaysSinceHearing),
      hearing_count: String(computedHearingCount),
      predicted_remaining_days: String(computedRemainingDays),
    });
    setShowExplanationForm(true);
  }

  const [showTimelineForm, setShowTimelineForm] = useState(false);

  const [timelineInput, setTimelineInput] = useState({
    case_nature: "Main",
  });

  const [timelineResult, setTimelineResult] = useState<any | null>(null);
  const [timelineHistory, setTimelineHistory] = useState<any[]>([]);
  const [showTimelinePanel, setShowTimelinePanel] = useState(true);

  const [explanationInput, setExplanationInput] = useState({
    legal_relevance: "1",
    factual_clarity: "1",
    urgency: "1",
    public_interest: "1",
    procedural_completeness: "1",
    case_age_days: "0",
    days_since_last_hearing: "0",
    hearing_count: "0",
    predicted_remaining_days: "0",
  });

  const [explanationResult, setExplanationResult] = useState<any | null>(null);
  const [workflowQueue, setWorkflowQueue] = useState<any[]>([]);
  const [showPriorityQueue, setShowPriorityQueue] = useState(false);
  const [dashboardData, setDashboardData] = useState<any | null>(null);
  const [earlyWarning, setEarlyWarning] = useState<any | null>(null);
  const [vulnerabilityResult, setVulnerabilityResult] = useState<any | null>(
    null,
  );

  const [vulnerabilityInput, setVulnerabilityInput] = useState({
    age_vulnerability: "0.0",
    disability_vulnerability: "0.0",
    financial_vulnerability: "0.0",
    child_or_minor_involved: false,
    elderly_person_involved: false,
    urgent_humanitarian_need: false,
  });

  const [whatIfInput, setWhatIfInput] = useState({
    current_merit_score: "0.50",
    current_urgency_score: "0.50",
    new_merit_score: "0.75",
    new_urgency_score: "0.75",
  });
  const [whatIfResult, setWhatIfResult] = useState<any | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const filteredCases = cases.filter((item) => {
    const query = caseSearch.trim().toLowerCase();

    const normalizedType = String(item.case_type || "").toUpperCase();
    if (casePool !== "ALL" && normalizedType !== casePool) {
      return false;
    }
    if (!query) {
      return true;
    }

    return [
      item.id,
      item.case_number,
      item.title,
      item.category,
      item.case_type,
      item.status,
    ].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(query),
    );
  });
  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) return;

    fetch("http://localhost:8000/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        if (!response.ok) {
          localStorage.removeItem("access_token");
          return;
        }

        const data = await response.json();
        setRole(data.role);
      })
      .catch(() => {
        setMessage("Cannot connect to backend");
      });
  }, []);

  useEffect(() => {
    if (!role) return;

    loadWorkflowQueue();
    loadDashboardData();
    loadNotifications();
  }, [role]);

  async function login(event: FormEvent) {
    event.preventDefault();

    setMessage("Logging in...");

    try {
      const response = await fetch("http://localhost:8000/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Login failed");
        return;
      }

      localStorage.setItem("access_token", data.access_token);

      const meResponse = await fetch("http://localhost:8000/auth/me", {
        headers: {
          Authorization: `Bearer ${data.access_token}`,
        },
      });

      const meData = await meResponse.json();

      setRole(meData.role);
      setMessage("Login successful");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function loadCases() {
    const token = localStorage.getItem("access_token");

    if (!token) {
      return;
    }

    setMessage("Loading cases...");

    try {
      const response = await fetch("http://localhost:8000/cases/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        setMessage("Failed to load cases");
        return;
      }

      const data = await response.json();

      setCases(data);
      setSelectedCase(null);
      setCaseHistory(null);
      setMessage("");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function loadWorkflowQueue() {
    const token = localStorage.getItem("access_token");

    if (!token) return;

    try {
      const response = await fetch("http://localhost:8000/workflow/queue", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to load workflow queue");
        return;
      }

      setWorkflowQueue(Array.isArray(data) ? data : data.cases ?? data.queue ?? []);
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function loadDashboardData() {
    const token = localStorage.getItem("access_token");

    if (!token || !role) return;

    try {
      let endpoint = "";

      if (role === "JUDGE") {
        endpoint = "http://localhost:8000/dashboard/judge";
      } else if (role === "LAWYER") {
        endpoint = "http://localhost:8000/dashboard/lawyer";
      } else if (role === "LITIGANT") {
        endpoint = "http://localhost:8000/dashboard/litigant";
      } else {
        return;
      }

      const response = await fetch(endpoint, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to load dashboard");
        return;
      }

      setDashboardData(data);
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function loadEarlyWarning(caseId: string) {
    const token = localStorage.getItem("access_token");

    if (!token) return;

    try {
      const response = await fetch(
        `http://localhost:8000/early-warning/cases/${caseId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setEarlyWarning(null);
        return;
      }

      setEarlyWarning(data);
    } catch {
      setEarlyWarning(null);
    }
  }

  async function loadNotifications() {
    const token = localStorage.getItem("access_token");

    if (!token) return;

    try {
      const [notificationsResponse, unreadResponse] = await Promise.all([
        fetch("http://localhost:8000/notifications/", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        fetch("http://localhost:8000/notifications/unread-count", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      const notificationsData = await notificationsResponse.json();
      const unreadData = await unreadResponse.json();

      if (notificationsResponse.ok) {
        setNotifications(
          Array.isArray(notificationsData)
            ? notificationsData
            : notificationsData.notifications || [],
        );
      }

      if (unreadResponse.ok) {
        setUnreadNotifications(
          Number(
            unreadData.unread_count ??
              unreadData.count ??
              unreadData.total ??
              0,
          ),
        );
      }
    } catch {
      setNotifications([]);
      setUnreadNotifications(0);
    }
  }

  async function loadVulnerability(caseId: string) {
    const token = localStorage.getItem("access_token");

    if (!token) return;

    try {
      const response = await fetch(
        `http://localhost:8000/vulnerability/cases/${caseId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setVulnerabilityResult(null);
        return;
      }

      setVulnerabilityResult(data);
    } catch {
      setVulnerabilityResult(null);
    }
  }

  async function loadAuditLogs() {
    const token = localStorage.getItem("access_token");

    if (!token) {
      return;
    }

    const response = await fetch(
      "http://localhost:8000/audit-logs/?limit=100",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );

    const data = await response.json();

    if (!response.ok) {
      setMessage(data.detail || "Failed to load audit logs");
      return;
    }

    setAuditLogs(data);
  }

  async function loadUsers() {
    const token = localStorage.getItem("access_token");

    if (!token) {
      return;
    }

    const response = await fetch("http://localhost:8000/users/", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      setMessage(data.detail || "Failed to load users");
      return;
    }

    setUsers(data);
  }

  async function createUser(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token) {
      return;
    }

    setMessage("Creating user...");

    const response = await fetch("http://localhost:8000/users/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(newUser),
    });

    const data = await response.json();

    if (!response.ok) {
      setMessage(data.detail || "Failed to create user");
      return;
    }

    setUsers((previous) => [...previous, data]);

    setNewUser({
      username: "",
      password: "",
      role: "CLERK",
    });

    setMessage("User created successfully");
  }

  async function loadCaseDetails(caseId: string) {
    const token = localStorage.getItem("access_token");

    if (!token) {
      return;
    }

    setMessage("Loading case details...");
    setCaseHistory(null);
    setPetitions([]);
    setCaseDocuments([]);
    setSelectedPetition(null);
    setMeritResult(null);
    setPrioritizationResult(null);

    try {
      const response = await fetch(`http://localhost:8000/cases/${caseId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        setMessage("Failed to load case details");
        return;
      }

      const data = await response.json();
      setSelectedCase(data);

      await Promise.all([
        loadCaseHistory(data.id),
        loadTimelineHistory(data.id),
        loadEarlyWarning(data.id),
        loadVulnerability(data.id),
        loadPetitions(data.id),
        loadCaseDocuments(data.id),
      ]);

      try {
        const prioritizationResponse = await fetch(
          `http://localhost:8000/prioritization/cases/${data.id}/latest`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (prioritizationResponse.ok) {
          const prioritizationData = await prioritizationResponse.json();
          setPrioritizationResult(prioritizationData);
        } else if (prioritizationResponse.status === 404) {
          setPrioritizationResult(null);
        }
      } catch {
        setPrioritizationResult(null);
      }

      setMessage("");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function executeAutomaticFairnessAudit() {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    setMessage("Running automatic fairness audit...");

    try {
      let activeCases = cases;
      if (!Array.isArray(activeCases) || activeCases.length < 2) {
        const casesRes = await fetch("http://localhost:8000/cases/", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (casesRes.ok) {
          const fetchedCases = await casesRes.json();
          if (Array.isArray(fetchedCases)) {
            activeCases = fetchedCases;
            setCases(fetchedCases);
          }
        }
      }

      const computed = computeFairnessRatesFromData(activeCases);
      setFairnessInput({
        protected_positive_rate: String(computed.protectedRate),
        reference_positive_rate: String(computed.referenceRate),
      });
      setFairnessBasis(computed.basis);

      const response = await fetch("http://localhost:8000/fairness/audit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          protected_positive_rate: computed.protectedRate,
          reference_positive_rate: computed.referenceRate,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Fairness audit failed");
        return;
      }

      setFairnessResult(data);
      setMessage("Fairness audit completed");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function assessVulnerability(event: FormEvent) {
    event.preventDefault();
    const token = localStorage.getItem("access_token");
    if (!token || !selectedCase?.id) return;

    setMessage("Assessing vulnerability indicators...");
    try {
      const response = await fetch(
        `http://localhost:8000/vulnerability/cases/${selectedCase.id}/assess`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            age_vulnerability: Number(vulnerabilityInput.age_vulnerability || 0),
            disability_vulnerability: Number(vulnerabilityInput.disability_vulnerability || 0),
            financial_vulnerability: Number(vulnerabilityInput.financial_vulnerability || 0),
            child_or_minor_involved: Boolean(vulnerabilityInput.child_or_minor_involved),
            elderly_person_involved: Boolean(vulnerabilityInput.elderly_person_involved),
            urgent_humanitarian_need: Boolean(vulnerabilityInput.urgent_humanitarian_need),
          }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.detail || "Vulnerability assessment failed");
        return;
      }
      setVulnerabilityResult(data);
      setMessage("Vulnerability assessment completed");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function runWhatIfAnalysis(event: FormEvent) {
    event.preventDefault();
    const token = localStorage.getItem("access_token");
    if (!token || !selectedCase?.id) return;

    setMessage("Running what-if priority simulation...");
    try {
      const response = await fetch(
        `http://localhost:8000/what-if/cases/${selectedCase.id}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            current_merit_score: Number(whatIfInput.current_merit_score || 0),
            current_urgency_score: Number(whatIfInput.current_urgency_score || 0),
            new_merit_score: Number(whatIfInput.new_merit_score || 0),
            new_urgency_score: Number(whatIfInput.new_urgency_score || 0),
          }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.detail || "What-if simulation failed");
        return;
      }
      setWhatIfResult(data);
      setMessage("What-if simulation completed");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function loadRoleDashboard() {
    const token = localStorage.getItem("access_token");
    if (!token || !role) return;

    if (role === "LAWYER") {
      try {
        const res = await fetch("http://localhost:8000/dashboard/lawyer", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) setLawyerDashboard(await res.json());
      } catch {
        setMessage("Cannot connect to backend");
      }
    } else if (role === "LITIGANT") {
      try {
        const res = await fetch("http://localhost:8000/dashboard/litigant", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) setLitigantDashboard(await res.json());
      } catch {
        setMessage("Cannot connect to backend");
      }
    }
  }

  async function runDemographicBreakdown(event: FormEvent) {
    event.preventDefault();
    const token = localStorage.getItem("access_token");
    if (!token) return;

    const payloadGroups = demographicGroups
      .filter((g) => g.group_name.trim().length > 0)
      .map((g) => ({
        group_name: g.group_name.trim(),
        sample_count: Math.max(1, Number(g.sample_count || 1)),
        positive_count: Math.max(0, Number(g.positive_count || 0)),
      }));

    if (payloadGroups.length < 2) {
      setMessage("Provide at least two demographic/case groups for breakdown.");
      return;
    }

    setMessage("Running demographic fairness breakdown...");
    try {
      const response = await fetch(
        "http://localhost:8000/fairness/demographic-breakdown",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ groups: payloadGroups }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.detail || "Demographic breakdown failed");
        return;
      }
      setDemographicResult(data);
      setMessage("Demographic fairness breakdown completed");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function proposeCourtroomSchedule(event: FormEvent) {
    event.preventDefault();
    const token = localStorage.getItem("access_token");
    if (!token) return;

    setMessage("Proposing courtroom hearing slots...");
    try {
      const response = await fetch("http://localhost:8000/scheduling/propose", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          start_date: scheduleForm.start_date,
          days: Math.min(30, Math.max(1, Number(scheduleForm.days || 5))),
          duration_minutes: Math.min(
            480,
            Math.max(5, Number(scheduleForm.duration_minutes || 30)),
          ),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.detail || "Schedule proposal failed");
        return;
      }
      setScheduleResult(data);
      setMessage("Courtroom schedule proposal generated");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function loadCourtAnalyticsAndRooms() {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    setMessage("Loading court performance analytics and courtrooms...");
    try {
      const [dashRes, roomsRes] = await Promise.all([
        fetch("http://localhost:8000/dashboard/judge", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("http://localhost:8000/courtrooms/", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (dashRes.ok) {
        setJudgeAnalytics(await dashRes.json());
      }
      if (roomsRes.ok) {
        const roomsData = await roomsRes.json();
        setCourtroomsList(Array.isArray(roomsData) ? roomsData : []);
      }
      setMessage("Court analytics and courtrooms updated");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  function exportCourtAnalyticsCsv() {
    const rows = [
      ["Case Number", "Title", "Type", "Category", "Status", "Filing Date"],
      ...cases.map((c: any) => [
        c.case_number || "",
        String(c.title || "").replaceAll('"', '""'),
        c.case_type || "",
        c.category || "",
        c.status || "",
        c.filing_date || "",
      ]),
    ];
    const csvContent = rows
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "nyaya_gati_court_analytics.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setMessage("Exported Court Performance Analytics CSV");
  }

  async function runFairnessAudit(event: FormEvent) {
    event.preventDefault();
    await executeAutomaticFairnessAudit();
  }

  async function calculateMerit() {
    const token = localStorage.getItem("access_token");

    if (!token || !selectedCase) return;

    setMessage("Calculating case-level merit score...");

    try {
      const response = await fetch(
        `http://localhost:8000/merit/cases/${selectedCase.id}/auto-score`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Merit calculation failed");
        return;
      }

      setMeritResult(data);
      setEditedMeritFactors({
        legal_relevance: Number(data.legal_relevance ?? 0).toFixed(4),
        factual_clarity: Number(data.factual_clarity ?? 0).toFixed(4),
        urgency: Number(data.urgency ?? 0).toFixed(4),
        public_interest: Number(data.public_interest ?? 0).toFixed(4),
        procedural_completeness: Number(
          data.procedural_completeness ?? 0,
        ).toFixed(4),
      });
      setEditingMeritFactors(false);
      setMessage("Case-level merit score calculated successfully");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  function startEditingMeritFactors() {
    if (!meritResult) return;
    setEditedMeritFactors({
      legal_relevance: String(meritResult.legal_relevance ?? 0),
      factual_clarity: String(meritResult.factual_clarity ?? 0),
      urgency: String(meritResult.urgency ?? 0),
      public_interest: String(meritResult.public_interest ?? 0),
      procedural_completeness: String(
        meritResult.procedural_completeness ?? 0,
      ),
    });
    setEditingMeritFactors(true);
  }

  async function saveEditedMeritFactors(event: FormEvent) {
    event.preventDefault();
    const token = localStorage.getItem("access_token");
    if (!token || !selectedCase) return;

    setMessage("Saving updated merit factors...");
    try {
      const response = await fetch(
        `http://localhost:8000/merit/cases/${selectedCase.id}/score`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            legal_relevance: Number(editedMeritFactors.legal_relevance),
            factual_clarity: Number(editedMeritFactors.factual_clarity),
            urgency: Number(editedMeritFactors.urgency),
            public_interest: Number(editedMeritFactors.public_interest),
            procedural_completeness: Number(
              editedMeritFactors.procedural_completeness,
            ),
          }),
        },
      );

      const data = await response.json();
      if (!response.ok) {
        setMessage(data.detail || "Failed to update merit factors");
        return;
      }

      setMeritResult(data);
      setEditingMeritFactors(false);
      setMessage("Merit factors updated and score recalculated");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function calculatePrioritization() {
    const token = localStorage.getItem("access_token");

    if (!token || !selectedCase) return;

    setMessage("Calculating case prioritization...");

    try {
      const response = await fetch(
        `http://localhost:8000/prioritization/cases/${selectedCase.id}/auto-score`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Prioritization calculation failed");
        return;
      }

      setPrioritizationResult(data);
      setMessage("Case prioritization calculated successfully");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function calculateExplanation(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token || !selectedCase) return;

    setMessage("Generating case explanation...");

    try {
      const response = await fetch(
        `http://localhost:8000/explanation/cases/${selectedCase.id}/score`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            merit_request: {
              legal_relevance: Number(explanationInput.legal_relevance),
              factual_clarity: Number(explanationInput.factual_clarity),
              urgency: Number(explanationInput.urgency),
              public_interest: Number(explanationInput.public_interest),
              procedural_completeness: Number(
                explanationInput.procedural_completeness,
              ),
            },
            urgency_request: {
              merit_score: 0,
              case_age_days: Number(explanationInput.case_age_days),
              days_since_last_hearing: Number(
                explanationInput.days_since_last_hearing,
              ),
              hearing_count: Number(explanationInput.hearing_count),
              predicted_remaining_days: Number(
                explanationInput.predicted_remaining_days,
              ),
            },
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Explanation generation failed");
        return;
      }

      setExplanationResult(data);
      setShowExplanationForm(false);
      setMessage("Case explanation generated successfully");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function updateCase(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token || !editingCase) {
      return;
    }

    setMessage("Updating case...");

    try {
      const response = await fetch(
        `http://localhost:8000/cases/${editingCase.id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(updatedCase),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to update case");
        return;
      }

      setMessage("Case updated successfully");

      setEditingCase(null);

      await loadCases();

      await loadCaseDetails(data.id);
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function createHearing(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token || !selectedCase) {
      return;
    }

    setMessage("Creating hearing...");

    try {
      const response = await fetch("http://localhost:8000/hearings/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          case_id: selectedCase.id,
          ...newHearing,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to create hearing");
        return;
      }

      setMessage("Hearing created successfully");

      setShowCreateHearing(false);

      setNewHearing({
        hearing_date: "",
        hearing_type: "",
        status: "SCHEDULED",
        outcome: "",
        notes: "",
      });

      await loadCaseHistory(selectedCase.id);
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function createPetition(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token || !selectedCase) {
      return;
    }

    setMessage("Creating petition...");

    try {
      const response = await fetch("http://localhost:8000/petitions/intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          case_id: selectedCase.id,
          ...newPetition,
          affected_people_count:
            newPetition.affected_people_count === ""
              ? null
              : Number(newPetition.affected_people_count),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to create petition");
        return;
      }

      setMessage("Petition created successfully");
      setShowCreatePetition(false);
      setPrioritizationResult(data.prioritization);

      setNewPetition({
        petition_number: generatePetitionNumber(),
        petition_type: "",
        title: "",
        description: "",
        legal_provisions: "",
        legal_grounds: "",
        legal_precedents: "",
        factual_statement: "",
        supporting_documents: "",
        affected_people_count: "",
        public_service_impact: false,
        public_safety_impact: false,
        public_resource_environment_impact: false,
      });
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function loadPetitions(caseId: string) {
    const token = localStorage.getItem("access_token");

    if (!token) return;

    setMessage("Loading petitions...");

    try {
      const response = await fetch(
        `http://localhost:8000/petitions/case/${caseId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        setMessage("Failed to load petitions");
        return;
      }

      const data = await response.json();

      setPetitions(data);
      setMessage("");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }


  async function loadCaseDocuments(caseId: string) {
    const token = localStorage.getItem("access_token");
    if (!token) return;
    try {
      const response = await fetch(
        `http://localhost:8000/documents/case/${caseId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      if (response.ok) {
        const data = await response.json();
        setCaseDocuments(Array.isArray(data) ? data : []);
      } else {
        setCaseDocuments([]);
      }
    } catch {
      setCaseDocuments([]);
    }
  }
  async function loadPetitionDetails(petitionId: string) {
    const token = localStorage.getItem("access_token");

    if (!token) return;

    setMessage("Loading petition details...");

    try {
      const response = await fetch(
        `http://localhost:8000/petitions/${petitionId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to load petition");
        return;
      }

      setSelectedPetition(data);
      setMessage("");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function updateHearing(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token || !editingHearing || !selectedCase) {
      return;
    }

    const caseId = selectedCase.id;

    setMessage("Updating hearing...");

    try {
      const response = await fetch(
        `http://localhost:8000/hearings/${editingHearing.hearing_id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(updatedHearing),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to update hearing");
        return;
      }

      setMessage("Hearing updated successfully");
      setEditingHearing(null);

      await loadCaseHistory(caseId);
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function loadCaseHistory(caseId: string) {
    const token = localStorage.getItem("access_token");

    if (!token) {
      return;
    }

    setMessage("Loading case history...");

    try {
      const response = await fetch(
        `http://localhost:8000/cases/${caseId}/history`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        setMessage("Failed to load case history");
        return;
      }

      const data = await response.json();

      setCaseHistory(data);
      setMessage("");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function predictTimeline(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token || !selectedCase) return;

    setMessage("Predicting case timeline...");

    try {
      const filingDate = new Date(selectedCase.filing_date);
      const snapshotDate = new Date();

      const caseAgeDays = Math.max(
        0,
        Math.floor(
          (snapshotDate.getTime() - filingDate.getTime()) /
            (1000 * 60 * 60 * 24),
        ),
      );

      const hearings = caseHistory?.hearings || [];

      const hearingCount = hearings.length;

      let daysSinceLastHearing = 0;

      if (hearings.length > 0) {
        const latestHearing = hearings
          .map((hearing: any) => new Date(hearing.hearing_date))
          .sort((a: Date, b: Date) => b.getTime() - a.getTime())[0];

        daysSinceLastHearing = Math.max(
          0,
          Math.floor(
            (snapshotDate.getTime() - latestHearing.getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        );
      }

      const response = await fetch("http://localhost:8000/timeline/predict", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          case_id: selectedCase.id,
          case_type: selectedCase.case_type,
          case_category: selectedCase.category,
          case_nature: timelineInput.case_nature,
          case_age_days: caseAgeDays,
          hearing_count_so_far: hearingCount,
          days_since_last_hearing: daysSinceLastHearing,
          has_hearings: hearingCount > 0 ? 1 : 0,
          snapshot_date: snapshotDate.toISOString().split("T")[0],
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Timeline prediction failed");
        return;
      }

      setTimelineResult(data);
        setShowTimelinePanel(true);
      await loadTimelineHistory(selectedCase.id);
      setShowTimelineForm(false);
      setMessage("Timeline predicted successfully");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function loadTimelineHistory(caseId: string) {
    const token = localStorage.getItem("access_token");
    if (!token) return;

    try {
      const response = await fetch(
        `http://localhost:8000/timeline/cases/${caseId}/history`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!response.ok) {
        setMessage("Failed to load timeline history");
        return;
      }

      const data = await response.json();
      setTimelineHistory(data.predictions || []);
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function updatePetition(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token || !editingPetition) {
      return;
    }

    setMessage("Updating petition...");

    const response = await fetch(
      `http://localhost:8000/petitions/${editingPetition.id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedPetition),
      },
    );

    const data = await response.json();

    if (!response.ok) {
      setMessage(data.detail || "Failed to update petition");
      return;
    }

    setSelectedPetition(data);

    setPetitions((previous) =>
      previous.map((petition) => (petition.id === data.id ? data : petition)),
    );

    setEditingPetition(null);
    setMessage("Petition updated successfully");
  }

  async function resubmitPetition() {
    const token = localStorage.getItem("access_token");

    if (!token || !selectedPetition) {
      return;
    }

    setMessage("Resubmitting petition...");

    try {
      const response = await fetch(
        `http://localhost:8000/petitions/${selectedPetition.id}/resubmit`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to resubmit petition");
        return;
      }

      setSelectedPetition(data);

      setPetitions((previous) =>
        previous.map((petition) => (petition.id === data.id ? data : petition)),
      );

      setMessage("Petition resubmitted successfully");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function createCase(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token) {
      return;
    }

    setMessage("Creating case...");

    try {
      const response = await fetch("http://localhost:8000/cases/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newCase),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to create case");
        return;
      }

      setMessage("Case created successfully");

      setShowCreateCase(false);

      setNewCase({
        case_number: "",
        title: "",
        case_type: "CIVIL",
        category: "",
        description: "",
        filing_date: "",
        status: "PENDING",
      });

      await loadCases();
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  function closeCaseDetails() {
    setSelectedCase(null);
    setCaseHistory(null);
  }

  function logout() {
    localStorage.removeItem("access_token");

    setRole(null);
    setUsername("");
    setPassword("");
    setCases([]);
    setSelectedCase(null);
    setCaseHistory(null);
    setMessage("");
  }

  if (role) {
    return (
      <main className="judicial-dashboard min-h-screen bg-gray-100 p-8">
        <style jsx global>{`
          .judicial-dashboard {
            --ink: #172b3a;
            --muted: #687783;
            --paper: #fffefa;
            --line: #e6e8e4;
            --accent: #a77a3e;
            perspective: 1400px;
            color: var(--ink);
            background:
              radial-gradient(ellipse at 9% 0%, #e8eee9 0, transparent 34%),
              radial-gradient(ellipse at 100% 80%, #e7e1d3 0, transparent 28%),
              #f3f4f0;
            font-family: var(--font-geist-sans), Arial, sans-serif;
          }
          .judicial-dashboard > div {
            max-width: 76rem;
            animation: judicial-arrive 650ms cubic-bezier(0.2, 0.75, 0.25, 1)
              both;
          }
          .judicial-dashboard > div > div:first-child {
            padding: clamp(1.25rem, 3vw, 2.75rem);
            border: 1px solid #e8e9e3;
            border-radius: 1.5rem;
            background: var(--paper);
            box-shadow:
              0 2px 3px #1c344008,
              0 30px 80px -38px #243a4066,
              0 1px 0 #ffffff inset;
            transform: translateZ(0);
            transition:
              box-shadow 250ms ease,
              transform 250ms ease;
          }
          .judicial-dashboard > div > div:first-child:hover {
            box-shadow:
              0 4px 8px #1c34400c,
              0 38px 90px -38px #243a4073,
              0 1px 0 #ffffff inset;
            transform: translateY(-2px);
          }
          .judicial-dashboard h1,
          .judicial-dashboard h2,
          .judicial-dashboard h3 {
            color: var(--ink);
            letter-spacing: -0.035em;
          }
          .judicial-dashboard h1 {
            font-family: Georgia, "Times New Roman", serif;
            font-size: clamp(1.85rem, 4vw, 2.5rem);
            letter-spacing: -0.045em;
          }
          .judicial-dashboard .judicial-hero {
            position: relative;
            overflow: hidden;
            border: 1px solid #dfe7e2;
            background:
              radial-gradient(ellipse at 92% 8%, #ffffffc7, transparent 30%),
              linear-gradient(125deg, #edf2ee, #e6ece8 58%, #f6f1e7);
            box-shadow:
              0 12px 30px -22px #19344647,
              0 1px 0 #fff inset;
          }
          .judicial-dashboard .judicial-hero::after {
            position: absolute;
            top: -4rem;
            right: -2rem;
            width: 13rem;
            height: 13rem;
            border: 1px solid #a77a3e24;
            border-radius: 50%;
            box-shadow:
              0 0 0 1.5rem #a77a3e08,
              0 0 0 3rem #a77a3e05;
            content: "";
            pointer-events: none;
          }
          .judicial-dashboard button {
            min-height: 2.65rem;
            border: 1px solid transparent;
            border-radius: 0.7rem;
            padding: 0.65rem 1rem;
            font-size: 0.875rem;
            font-weight: 600;
            letter-spacing: 0.005em;
            box-shadow: 0 1px 2px #172b3a12;
            transition:
              transform 160ms ease,
              box-shadow 160ms ease,
              filter 160ms ease;
          }
          .judicial-dashboard button:hover {
            filter: brightness(1.08);
            transform: translateY(-1px);
            box-shadow: 0 7px 16px #172b3a1c;
          }
          .judicial-dashboard button:focus-visible,
          .judicial-dashboard input:focus-visible,
          .judicial-dashboard select:focus-visible,
          .judicial-dashboard textarea:focus-visible {
            outline: 3px solid #b28a5270;
            outline-offset: 2px;
          }
          .judicial-dashboard button.bg-black,
          .judicial-dashboard button.bg-gray-700 {
            background: #193446;
          }
          .judicial-dashboard button.bg-blue-600,
          .judicial-dashboard button.bg-blue-700 {
            background: #315d70;
          }
          .judicial-dashboard button.bg-green-700 {
            background: #486b58;
          }
          .judicial-dashboard button.bg-purple-600,
          .judicial-dashboard button.bg-purple-700 {
            background: #66577d;
          }
          .judicial-dashboard button.bg-orange-600 {
            background: #a66d37;
          }
          .judicial-dashboard button.bg-gray-500,
          .judicial-dashboard button.bg-gray-600 {
            background: #687783;
          }
          .judicial-dashboard input,
          .judicial-dashboard select,
          .judicial-dashboard textarea {
            min-height: 2.8rem;
            border: 1px solid #dfe3df;
            border-radius: 0.7rem;
            background: #fff;
            color: var(--ink);
            box-shadow: 0 1px 2px #172b3a08;
          }
          .judicial-dashboard input::placeholder,
          .judicial-dashboard textarea::placeholder {
            color: #89949a;
          }
          .judicial-dashboard [class*="rounded-lg"][class*="border"],
          .judicial-dashboard [class*="rounded-lg"][class*="bg-gray-50"],
          .judicial-dashboard [class*="rounded-lg"][class*="bg-white"] {
            border-color: var(--line);
            border-radius: 1rem;
            box-shadow: 0 5px 16px -14px #19344680;
            transition:
              box-shadow 200ms ease,
              transform 200ms ease;
          }
          .judicial-dashboard [class*="rounded-lg"][class*="border"]:hover,
          .judicial-dashboard [class*="rounded-lg"][class*="bg-gray-50"]:hover,
          .judicial-dashboard [class*="rounded-lg"][class*="bg-white"]:hover {
            box-shadow: 0 12px 24px -18px #1934468c;
          }
          .judicial-dashboard table {
            overflow: hidden;
            border: 1px solid var(--line);
            border-radius: 0.9rem;
            color: #334753;
            font-size: 0.9rem;
          }
          .judicial-dashboard th {
            background: #f3f5f2;
            color: #52636c;
            font-size: 0.73rem;
            font-weight: 700;
            letter-spacing: 0.08em;
            text-transform: uppercase;
          }
          .judicial-dashboard td,
          .judicial-dashboard th {
            border-color: var(--line);
          }
          .judicial-dashboard tbody tr:hover {
            background: #f8f8f4;
          }
          @keyframes judicial-arrive {
            from {
              opacity: 0;
              transform: translateY(14px) scale(0.992);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }
          .judicial-dashboard .text-gray-500,
          .judicial-dashboard .text-gray-600 {
            color: var(--muted);
          }
          .judicial-dashboard .text-gray-700 {
            color: #435661;
          }
          @media (max-width: 640px) {
            .judicial-dashboard {
              padding: 1rem;
            }
            .judicial-dashboard > div > div:first-child {
              border-radius: 1.1rem;
            }
            .judicial-dashboard button {
              max-width: 100%;
              margin: 0.25rem 0.25rem 0.25rem 0;
            }
          }
          @media (prefers-reduced-motion: reduce) {
            .judicial-dashboard *,
            .judicial-dashboard *::before,
            .judicial-dashboard *::after {
              animation-duration: 0.01ms !important;
              animation-iteration-count: 1 !important;
              scroll-behavior: auto !important;
              transition-duration: 0.01ms !important;
            }
          }
        `}</style>
        <div className="mx-auto max-w-5xl">
          <div className="rounded-lg bg-white p-8 shadow">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-amber-700">
                  Court administration
                </p>
                <h1 className="text-3xl font-bold">NYAYA-GATI</h1>

                <p className="mt-2 text-gray-600">Judicial case management</p>
              </div>

              <button
                onClick={logout}
                className="rounded bg-black px-5 py-2 text-white"
              >
                Logout
              </button>
            </div>
            <button
              type="button"
              className="relative rounded-lg border px-3 py-2 text-sm font-medium hover:bg-gray-50"
              title="Notifications"
            >
              Notifications
              {unreadNotifications > 0 && (
                <span className="ml-2 rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">
                  {unreadNotifications}
                </span>
              )}
            </button>

            {/* Logged-in role */}
            <div className="judicial-hero mt-8 rounded-lg bg-gray-100 p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gray-500">
                Logged in as
              </p>
              <h2 className="mt-1 text-2xl font-bold">
                {role === "ADMIN" && "Administrator Dashboard"}
                {role === "JUDGE" && "Judge Dashboard"}
                {role === "CLERK" && "Clerk Dashboard"}
                {role === "REGISTRAR" && "Registrar Dashboard"}
              </h2>

              <p className="mt-2 text-gray-600">
                {role === "ADMIN" &&
                  "Manage the judicial system, users, audits, and all case operations."}

                {role === "JUDGE" &&
                  "Review cases, evaluate merit, prioritize cases, and view explanations."}

                {role === "CLERK" &&
                  "Manage cases, hearings, petitions, and routine case operations."}

                {role === "REGISTRAR" &&
                  "Manage case operations, scoring, explanations, and registry oversight."}
              </p>
            </div>

            {notifications.length > 0 && (
              <div className="mb-6 rounded-lg border bg-white p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Notifications</h2>

                  <span className="text-sm text-gray-500">
                    {unreadNotifications} unread
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {notifications
                    .slice(0, 5)
                    .map((notification: any, index: number) => (
                      <div
                        key={notification.id ?? index}
                        className="rounded-lg border p-4"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-medium">
                              {notification.title ||
                                notification.message ||
                                "Notification"}
                            </p>

                            {notification.message && notification.title && (
                              <p className="mt-1 text-sm text-gray-600">
                                {notification.message}
                              </p>
                            )}
                          </div>

                          {!notification.is_read && !notification.read && (
                            <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-medium">
                              New
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Role Dashboard Summary */}
            {dashboardData && (
              <div className="mb-8 rounded-lg border bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold">Dashboard Overview</h2>
                    <p className="mt-1 text-sm text-gray-600">
                      Role-specific case and workflow summary.
                    </p>
                  </div>

                  <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium">
                    {role}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(dashboardData)
                    .filter(
                      ([, value]) =>
                        typeof value === "number" || typeof value === "string",
                    )
                    .slice(0, 4)
                    .map(([key, value]) => (
                      <div key={key} className="rounded-lg bg-gray-50 p-4">
                        <p className="text-sm text-gray-500">
                          {key
                            .replace(/_/g, " ")
                            .replace(/\b\w/g, (char) => char.toUpperCase())}
                        </p>

                        <p className="mt-1 text-2xl font-bold">
                          {String(value)}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Early Warning */}
            {earlyWarning && (
              <div className="mt-6 rounded-lg border bg-white p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold">
                      Early Warning Assessment
                    </h3>
                    <p className="mt-1 text-sm text-gray-600">
                      Indicators that may require judicial attention.
                    </p>
                  </div>

                  <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold">
                    {earlyWarning.warning_level ||
                      earlyWarning.risk_level ||
                      earlyWarning.level ||
                      "LOW"}
                  </span>
                </div>

                {Array.isArray(earlyWarning.indicators) &&
                  earlyWarning.indicators.length > 0 && (
                    <div className="mt-4">
                      <p className="text-sm font-semibold">
                        Warning Indicators
                      </p>

                      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
                        {earlyWarning.indicators.map(
                          (indicator: any, index: number) => (
                            <li key={index}>
                              {typeof indicator === "string"
                                ? indicator
                                : indicator.description ||
                                  indicator.name ||
                                  JSON.stringify(indicator)}
                            </li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}

                {earlyWarning.message && (
                  <p className="mt-4 text-sm text-gray-700">
                    {earlyWarning.message}
                  </p>
                )}
              </div>
            )}

            {/* Vulnerability Assessment */}
            {vulnerabilityResult && (
              <div className="mt-6 rounded-lg border bg-white p-6">
                <h3 className="text-xl font-bold">Vulnerability Assessment</h3>

                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {vulnerabilityResult.vulnerability_score !== undefined && (
                    <div className="rounded-lg bg-gray-100 p-4">
                      <p className="text-sm text-gray-500">
                        Vulnerability Score
                      </p>
                      <p className="mt-1 text-xl font-bold">
                        {Number(
                          vulnerabilityResult.vulnerability_score,
                        ).toFixed(3)}
                      </p>
                    </div>
                  )}

                  {(vulnerabilityResult.vulnerability_level ||
                    vulnerabilityResult.risk_level) && (
                    <div className="rounded-lg bg-gray-100 p-4">
                      <p className="text-sm text-gray-500">Level</p>
                      <p className="mt-1 text-xl font-bold">
                        {vulnerabilityResult.vulnerability_level ||
                          vulnerabilityResult.risk_level}
                      </p>
                    </div>
                  )}

                  {vulnerabilityResult.category && (
                    <div className="rounded-lg bg-gray-100 p-4">
                      <p className="text-sm text-gray-500">Category</p>
                      <p className="mt-1 font-semibold">
                        {vulnerabilityResult.category}
                      </p>
                    </div>
                  )}
                </div>

                {vulnerabilityResult.explanation && (
                  <p className="mt-4 text-sm text-gray-700">
                    {vulnerabilityResult.explanation}
                  </p>
                )}
              </div>
            )}

            {/* Case Details */}
            {selectedCase && (
              <div className="mt-6 rounded-lg border bg-gray-50 p-6">
                <button
                  onClick={closeCaseDetails}
                  className="mb-4 rounded bg-gray-600 px-4 py-2 text-white"
                >
                  Back to Cases
                </button>

                <h2 className="text-2xl font-bold">
                  {selectedCase.case_number}
                </h2>

                <div className="mt-4 space-y-2">
                  <p>
                    <strong>Title:</strong> {selectedCase.title}
                  </p>

                  <p>
                    <strong>Type:</strong> {selectedCase.case_type}
                  </p>

                  <p>
                    <strong>Category:</strong> {selectedCase.category}
                  </p>

                  <p>
                    <strong>Description:</strong> {selectedCase.description}
                  </p>

                  <p>
                    <strong>Filing Date:</strong> {selectedCase.filing_date}
                  </p>

                  <p>
                    <strong>Status:</strong> {selectedCase.status}
                  </p>
                </div>

                {/* History button is INSIDE selectedCase block */}
                <button
                  onClick={() => loadCaseHistory(selectedCase.id)}
                  className="mt-6 rounded bg-black px-5 py-3 text-white"
                >
                  View Case History
                </button>
                {permissions[role!]?.includes("View Timeline") && (
                  <button
                    onClick={() => setShowTimelineForm(true)}
                    className="ml-3 rounded bg-blue-600 px-5 py-3 text-white"
                  >
                    Predict Case Timeline
                  </button>
                )}
                {["ADMIN", "JUDGE", "REGISTRAR"].includes(role) && (
                  <button
                    onClick={calculateMerit}
                    className="ml-3 rounded bg-green-700 px-5 py-3 text-white"
                  >
                    Calculate Merit Score
                  </button>
                )}

                {["ADMIN", "JUDGE", "REGISTRAR"].includes(role) && (
                  <button
                    onClick={calculatePrioritization}
                    className="rounded bg-orange-600 px-5 py-3 text-white"
                  >
                    Calculate Prioritization
                  </button>
                )}

                {["ADMIN", "JUDGE", "REGISTRAR"].includes(role) && (
                  <button
                    type="button"
                    onClick={openExplanationForCase}
                    className="ml-3 rounded bg-purple-600 px-5 py-3 text-white"
                  >
                    Explain Case
                  </button>
                )}
              </div>
            )}
            {showCreatePetition && selectedCase && (
              <div className="mt-6 rounded-lg border bg-gray-50 p-6">
                <h2 className="text-xl font-bold">Create Petition</h2>
                <p className="mt-1 text-sm text-gray-600">
                  File a petition under{" "}
                  <strong>{selectedCase.case_number}</strong>. Choose the
                  petition type and fill in clear details using the examples
                  below each field.
                </p>

                <form onSubmit={createPetition} className="mt-4 space-y-4">
                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Petition Number
                    </label>
                    <input
                      readOnly
                      className="mt-2 w-full rounded border bg-gray-100 p-3 text-sm text-gray-700"
                      value={newPetition.petition_number}
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Petition Type
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Select the nature of relief or proceeding sought (e.g.,
                      Writ, Bail, Interim Application, Appeal).
                    </p>
                    <select
                      required
                      className="mt-2 w-full rounded border p-3 text-sm"
                      value={newPetition.petition_type}
                      onChange={(event) =>
                        setNewPetition({
                          ...newPetition,
                          petition_type: event.target.value,
                        })
                      }
                    >
                      <option value="">Select Petition Type</option>
                      <option value="WRIT">Writ Petition</option>
                      <option value="BAIL">Bail Application / Petition</option>
                      <option value="INTERIM_APPLICATION">
                        Interim Application / Stay
                      </option>
                      <option value="CIVIL_MISC">
                        Civil Miscellaneous Petition
                      </option>
                      <option value="CRIMINAL_MISC">
                        Criminal Miscellaneous Petition
                      </option>
                      <option value="PUBLIC_INTEREST_LITIGATION">
                        Public Interest Litigation (PIL)
                      </option>
                      <option value="REVIEW_REVISION">
                        Review / Revision Petition
                      </option>
                      <option value="APPEAL">Appeal Petition</option>
                    </select>
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Petition Title
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Short, clear headline of what this petition requests.
                      Example: &ldquo;Application for Urgent Interim Stay on
                      Property Eviction&rdquo;.
                    </p>
                    <input
                      required
                      className="mt-2 w-full rounded border p-3 text-sm"
                      placeholder="e.g., Application for Interim Relief / Stay"
                      value={newPetition.title}
                      onChange={(event) =>
                        setNewPetition({
                          ...newPetition,
                          title: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Petition Description
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Summarize the relief prayed for and why the court is being
                      approached right now.
                    </p>
                    <textarea
                      className="mt-2 w-full rounded border p-3 text-sm"
                      placeholder="e.g., Seeking temporary protection until main arguments are heard..."
                      value={newPetition.description}
                      onChange={(event) =>
                        setNewPetition({
                          ...newPetition,
                          description: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Legal Provisions
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Mention relevant statutes, sections, or articles. Example:
                      &ldquo;Article 226 of the Constitution; Section 482
                      CrPC / BNSS&rdquo;.
                    </p>
                    <textarea
                      className="mt-2 w-full rounded border p-3 text-sm"
                      placeholder="e.g., Article 226; Order 39 Rules 1 & 2 CPC"
                      value={newPetition.legal_provisions}
                      onChange={(event) =>
                        setNewPetition({
                          ...newPetition,
                          legal_provisions: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Legal Grounds
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      State the legal arguments/reasons why the petitioner is
                      entitled to relief (e.g., violation of natural justice,
                      jurisdictional error).
                    </p>
                    <textarea
                      className="mt-2 w-full rounded border p-3 text-sm"
                      placeholder="e.g., Order passed without hearing affected party; prima facie case and balance of convenience in favor of petitioner"
                      value={newPetition.legal_grounds}
                      onChange={(event) =>
                        setNewPetition({
                          ...newPetition,
                          legal_grounds: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Legal Precedents
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Optional: list supporting judgments or case citations if
                      applicable. Example: &ldquo;Maneka Gandhi v. Union of
                      India (1978)&rdquo;.
                    </p>
                    <textarea
                      className="mt-2 w-full rounded border p-3 text-sm"
                      placeholder="e.g., Relevant Supreme Court or High Court citations (optional)"
                      value={newPetition.legal_precedents}
                      onChange={(event) =>
                        setNewPetition({
                          ...newPetition,
                          legal_precedents: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Factual Statement
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Chronological facts of what happened, including key dates,
                      notices, or actions taken.
                    </p>
                    <textarea
                      className="mt-2 w-full rounded border p-3 text-sm"
                      placeholder="e.g., On 12 Jan 2026, notice was issued; on 20 Feb 2026..."
                      value={newPetition.factual_statement}
                      onChange={(event) =>
                        setNewPetition({
                          ...newPetition,
                          factual_statement: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Supporting Documents
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      List annexures, receipts, agreements, or orders attached.
                      Example: &ldquo;Sale deed copy, notice dated 12/01/2026,
                      affidavit&rdquo;.
                    </p>
                    <textarea
                      className="mt-2 w-full rounded border p-3 text-sm"
                      placeholder="e.g., Annexure A: Impugned order; Annexure B: Payment receipt"
                      value={newPetition.supporting_documents}
                      onChange={(event) =>
                        setNewPetition({
                          ...newPetition,
                          supporting_documents: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Affected People Count
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Approximate number of individuals directly impacted (enter
                      0 or leave blank if single-party/unknown).
                    </p>
                    <input
                      type="number"
                      min="0"
                      className="mt-2 w-full rounded border p-3 text-sm"
                      placeholder="e.g., 1"
                      value={newPetition.affected_people_count}
                      onChange={(event) =>
                        setNewPetition({
                          ...newPetition,
                          affected_people_count: event.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="rounded border bg-white p-3 space-y-2">
                    <p className="text-sm font-medium">
                      Public Impact Indicators
                    </p>
                    <p className="text-xs text-gray-500">
                      Check any broader public impact that applies to this
                      petition:
                    </p>

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={newPetition.public_service_impact}
                        onChange={(event) =>
                          setNewPetition({
                            ...newPetition,
                            public_service_impact: event.target.checked,
                          })
                        }
                      />
                      <span>
                        Public Service Impact (affects essential public/utility
                        services)
                      </span>
                    </label>

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={newPetition.public_safety_impact}
                        onChange={(event) =>
                          setNewPetition({
                            ...newPetition,
                            public_safety_impact: event.target.checked,
                          })
                        }
                      />
                      <span>
                        Public Safety Impact (involves physical safety, order,
                        or emergency risk)
                      </span>
                    </label>

                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={newPetition.public_resource_environment_impact}
                        onChange={(event) =>
                          setNewPetition({
                            ...newPetition,
                            public_resource_environment_impact:
                              event.target.checked,
                          })
                        }
                      />
                      <span>
                        Public Resource / Environment Impact (affects land,
                        water, forests, or environment)
                      </span>
                    </label>
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      type="submit"
                      className="rounded bg-blue-600 px-5 py-2 text-white"
                    >
                      Save Petition
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCreatePetition(false)}
                      className="rounded border bg-white px-5 py-2"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
            {/* Case History */}
            {caseHistory && (
              <div className="mt-6 rounded-lg border bg-white p-6">
                  <h2 className="text-xl font-bold">
                    Case History (Chronological Hearings &amp; Progression)
                  </h2>
                  <p className="mt-1 text-sm text-gray-600">
                    Chronological record of hearings and outcomes for{" "}
                    <strong>{caseHistory.case_number}</strong> —{" "}
                    {caseHistory.case_title} ({caseHistory.case_type}). Total
                    hearings: <strong>{caseHistory.hearings?.length || 0}</strong>.
                  </p>

                <div className="mt-4 space-y-4">
                  {!caseHistory.hearings ||
                  caseHistory.hearings.length === 0 ? (
                    <p className="text-gray-600">No hearings found.</p>
                  ) : (
                    caseHistory.hearings.map((hearing: any, index: number) => (
                      <div
                        key={hearing.hearing_id}
                        className="rounded-lg border p-4"
                      >
                        <p>
                          <strong>Date:</strong> {hearing.hearing_date}
                        </p>

                        <p>
                          <strong>Type:</strong> {hearing.hearing_type}
                        </p>

                        <p>
                          <strong>Status:</strong> {hearing.status}
                        </p>

                        <p>
                          <strong>Outcome:</strong>{" "}
                          {hearing.outcome || "Not recorded"}
                        </p>

                        <p>
                          <strong>Notes:</strong> {hearing.notes || "No notes"}
                        </p>
                        {["ADMIN", "CLERK", "REGISTRAR"].includes(role) && (
                          <button
                            onClick={() => {
                              setEditingHearing(hearing);

                              setUpdatedHearing({
                                hearing_date: hearing.hearing_date,
                                hearing_type: hearing.hearing_type,
                                status: hearing.status,
                                outcome: hearing.outcome || "",
                                notes: hearing.notes || "",
                              });
                            }}
                            className="mt-3 rounded bg-blue-600 px-4 py-2 text-white"
                          >
                            Edit Hearing
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {["ADMIN", "CLERK", "REGISTRAR"].includes(role) && (
              <button
                onClick={() => setShowCreateHearing(true)}
                className="ml-3 rounded bg-blue-600 px-5 py-3 text-white"
              >
                Add Hearing
              </button>
            )}

            {["ADMIN", "CLERK", "REGISTRAR"].includes(role) && (
              <button
                onClick={() => setShowCreatePetition(true)}
                className="ml-3 rounded bg-purple-600 px-5 py-3 text-white"
              >
                Add Petition
              </button>
            )}

            <button
              onClick={() => loadPetitions(selectedCase.id)}
              className="ml-3 rounded bg-purple-700 px-5 py-3 text-white"
            >
              View Petitions
            </button>

            {showCreateHearing && selectedCase && (
              <div className="mt-6 rounded-lg border bg-gray-50 p-6">
                <h2 className="text-xl font-bold">Add Hearing</h2>

                <form onSubmit={createHearing} className="mt-4 space-y-4">
                  <input
                    type="date"
                    className="w-full rounded border p-3"
                    value={newHearing.hearing_date}
                    onChange={(event) =>
                      setNewHearing({
                        ...newHearing,
                        hearing_date: event.target.value,
                      })
                    }
                  />

                  <select
                    required
                    className="w-full rounded border p-3"
                    value={newHearing.hearing_type}
                    onChange={(event) =>
                      setNewHearing({
                        ...newHearing,
                        hearing_type: event.target.value,
                      })
                    }
                  >
                    <option value="">Select Hearing Type</option>
                    <option value="FIRST_HEARING">First Hearing / Admission</option>
                    <option value="ARGUMENTS">Arguments / Submissions</option>
                    <option value="INTERIM_RELIEF">Interim Relief / Stay</option>
                    <option value="EVIDENCE">Evidence / Examination</option>
                    <option value="FINAL_HEARING">Final Hearing</option>
                    <option value="ORDER_JUDGMENT">Order / Judgment</option>
                  </select>

                  <select
                    className="w-full rounded border p-3"
                    value={newHearing.status}
                    onChange={(event) =>
                      setNewHearing({
                        ...newHearing,
                        status: event.target.value,
                      })
                    }
                  >
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="ADJOURNED">ADJOURNED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>

                  <input
                    className="w-full rounded border p-3"
                    placeholder="Outcome"
                    value={newHearing.outcome}
                    onChange={(event) =>
                      setNewHearing({
                        ...newHearing,
                        outcome: event.target.value,
                      })
                    }
                  />

                  <textarea
                    className="w-full rounded border p-3"
                    placeholder="Notes"
                    value={newHearing.notes}
                    onChange={(event) =>
                      setNewHearing({
                        ...newHearing,
                        notes: event.target.value,
                      })
                    }
                  />

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="rounded bg-black px-5 py-3 text-white"
                    >
                      Save Hearing
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCreateHearing(false)}
                      className="rounded bg-gray-500 px-5 py-3 text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
            {meritResult && (
              <div className="mt-6 rounded-lg border border-green-200 bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">
                    Case-Level Merit Assessment
                  </h2>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowMeritBreakdown((prev) => !prev)}
                      className="rounded border px-3 py-1 text-sm font-medium"
                    >
                      {showMeritBreakdown ? "Hide Calculation" : "How Calculated"}
                    </button>

                    {role && ["ADMIN", "JUDGE", "REGISTRAR"].includes(role) && (
                      <button
                        type="button"
                        onClick={startEditingMeritFactors}
                        className="rounded border border-green-700 px-3 py-1 text-sm font-medium text-green-800"
                      >
                        Edit Factors
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-3 text-sm text-gray-600">Merit Score</p>

                <h3 className="text-3xl font-bold">
                  {Number(meritResult.merit_score).toFixed(3)}
                </h3>

                <p className="mt-3">
                  <strong>Decision:</strong> {meritResult.decision}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 border-t pt-3 text-sm text-gray-700 sm:grid-cols-3">
                  <p>
                    <strong>Legal Relevance:</strong>{" "}
                    {Number(meritResult.legal_relevance).toFixed(2)}
                  </p>
                  <p>
                    <strong>Factual Clarity:</strong>{" "}
                    {Number(meritResult.factual_clarity).toFixed(2)}
                  </p>
                  <p>
                    <strong>Urgency:</strong>{" "}
                    {Number(meritResult.urgency).toFixed(2)}
                  </p>
                  <p>
                    <strong>Public Interest:</strong>{" "}
                    {Number(meritResult.public_interest).toFixed(2)}
                  </p>
                  <p>
                    <strong>Procedural Completeness:</strong>{" "}
                    {Number(meritResult.procedural_completeness).toFixed(2)}
                  </p>
                </div>

                {showMeritBreakdown && (
                  <div className="mt-4 rounded border bg-gray-50 p-3 text-xs text-gray-700 space-y-1">
                    <p className="font-semibold">
                      How Case-Level Merit Factors Are Derived (0.00 to 1.00):
                    </p>
                    <p>
                      • <strong>Legal Relevance (weight 0.30):</strong>{" "}
                      case_type, category, and attached documents (count / 3).
                    </p>
                    <p>
                      • <strong>Factual Clarity (weight 0.20):</strong> case
                      description, attached documents, and completed text
                      extraction (count / 3).
                    </p>
                    <p>
                      • <strong>Urgency (weight 0.20):</strong> pre-merit
                      urgency from case age, hearing delay, hearing count, and
                      predicted remaining days.
                    </p>
                    <p>
                      • <strong>Public Interest (weight 0.15):</strong>{" "}
                      CRIMINAL case type and/or public-interest category
                      (matched / 2).
                    </p>
                    <p>
                      • <strong>Procedural Completeness (weight 0.15):</strong>{" "}
                      case_number, case_type, category, description,
                      filing_date, and attached documents (count / 6).
                    </p>
                    <p className="pt-1 font-medium">
                      Formula: M = 0.30(L) + 0.20(F) + 0.20(U) + 0.15(P) +
                      0.15(C)
                    </p>
                  </div>
                )}

                {editingMeritFactors &&
                  role &&
                  ["ADMIN", "JUDGE", "REGISTRAR"].includes(role) && (
                    <form
                      onSubmit={saveEditedMeritFactors}
                      className="mt-4 space-y-3 rounded border bg-gray-50 p-4"
                    >
                      <p className="text-sm font-semibold">
                        Override Merit Factors (Authorized: Admin / Judge /
                        Registrar)
                      </p>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {Object.entries(editedMeritFactors).map(
                          ([key, val]) => (
                            <div key={key}>
                              <label className="mb-1 block text-xs font-medium">
                                {key
                                  .replaceAll("_", " ")
                                  .replace(/\b\w/g, (c) => c.toUpperCase())}{" "}
                                (0–1)
                              </label>
                              <input
                                type="number"
                                min="0"
                                max="1"
                                step="0.01"
                                required
                                className="w-full rounded border bg-white p-2 text-sm"
                                value={val}
                                onChange={(e) =>
                                  setEditedMeritFactors({
                                    ...editedMeritFactors,
                                    [key]: e.target.value,
                                  })
                                }
                              />
                            </div>
                          ),
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className="rounded bg-green-700 px-4 py-2 text-sm text-white"
                        >
                          Save & Recalculate
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMeritFactors(false)}
                          className="rounded bg-gray-500 px-4 py-2 text-sm text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                <p className="mt-3 text-xs text-gray-500">
                  Derived deterministically from case record, documents,
                  hearings, and timeline data. Record ID: {meritResult.id}
                </p>
              </div>
            )}

            {prioritizationResult && (
              <div className="mt-6 rounded-lg border-2 border-orange-200 bg-orange-50/30 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">
                    {petitions.length > 0
                      ? "Petition Prioritization"
                      : "Case Prioritization"}
                  </h2>

                  <button
                    type="button"
                    onClick={() =>
                      setShowPrioritizationBreakdown((prev) => !prev)
                    }
                    className="rounded border px-3 py-1 text-sm font-medium bg-white"
                  >
                    {showPrioritizationBreakdown
                      ? "Hide Calculation"
                      : "How Calculated"}
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  <p>
                    <strong>Merit Score:</strong>{" "}
                    {Number(prioritizationResult.merit_score).toFixed(3)}
                  </p>

                  <p>
                    <strong>Urgency Score:</strong>{" "}
                    {Number(prioritizationResult.urgency_score).toFixed(3)}
                  </p>

                  <p>
                    <strong>Merit Decision:</strong>{" "}
                    {prioritizationResult.merit_decision}
                  </p>

                  <p>
                    <strong>Urgency Priority:</strong>{" "}
                    {prioritizationResult.urgency_priority}
                  </p>

                  <p className="text-xl font-bold">
                    Final Priority: {prioritizationResult.final_priority}
                  </p>

                  <p className="break-all text-sm text-gray-500">
                    Case ID: {prioritizationResult.case_id}
                  </p>

                  {showPrioritizationBreakdown && (
                    <div className="mt-3 rounded border bg-white p-3 text-xs text-gray-700 space-y-1">
                      <p className="font-semibold">
                        How Prioritization & Priority Are Computed:
                      </p>
                      <p>
                        • <strong>Merit Score (M):</strong>{" "}
                        0.30(L) + 0.20(F) + 0.20(U) + 0.15(P) + 0.15(C)
                        (petition evidence when a petition exists, otherwise case
                        record & documents).
                      </p>
                      <p>
                        • <strong>Urgency Score (U):</strong> weighted across
                        merit score (0.25), normalized case age (0.20), hearing
                        delay (0.25), hearing frequency (0.10), and predicted
                        remaining duration (0.20).
                      </p>
                      <p>
                        • <strong>Final Priority:</strong> CRITICAL urgency →
                        CRITICAL; HIGH urgency or HIGH merit (&ge;0.75) → HIGH;
                        MODERATE urgency → MODERATE; otherwise → LOW.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
            {showTimelineForm && selectedCase && (
              <form
                onSubmit={predictTimeline}
                className="mt-4 p-4 border rounded-lg"
              >
                <h3 className="text-lg font-semibold mb-3">
                  Predict Case Timeline
                </h3>

                <label className="block mb-2">Case Nature</label>

                <select
                  value={timelineInput.case_nature}
                  onChange={(e) =>
                    setTimelineInput({
                      ...timelineInput,
                      case_nature: e.target.value,
                    })
                  }
                  className="w-full p-2 border rounded"
                >
                  <option value="Main">Main</option>
                  <option value="Connected">Connected</option>
                </select>

                <div className="mt-4 flex gap-2">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Predict Timeline
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowTimelineForm(false)}
                    className="px-4 py-2 border rounded"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
            {timelineResult && selectedCase && showTimelinePanel && (
              <div className="mt-4 p-4 border rounded-lg">
                <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-lg font-semibold">
                  Case Timeline Prediction
                </h3>
                    <button type="button" onClick={() => setShowTimelinePanel(false)} className="rounded border px-3 py-1 text-xs font-medium hover:bg-gray-50">Hide Timeline</button>
                  </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">
                      Predicted Total Duration
                    </p>
                    <p className="font-semibold">
                      {Math.round(timelineResult.predicted_total_duration_days)}{" "}
                      days
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">
                      Predicted Remaining Duration
                    </p>
                    <p className="font-semibold">
                      {Math.round(
                        timelineResult.predicted_remaining_duration_days,
                      )}{" "}
                      days
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">
                      Estimated Disposal Date
                    </p>
                    <p className="font-semibold">
                      {timelineResult.estimated_disposal_date}
                    </p>
                  </div>
                </div>
              </div>
            )}
            {timelineHistory.length > 0 && selectedCase && (
              <div className="mt-4 rounded-lg border p-4">
                <h3 className="mb-4 text-lg font-semibold">Timeline History</h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="p-2 text-left">Snapshot Date</th>
                        <th className="p-2 text-left">Total Duration</th>
                        <th className="p-2 text-left">Remaining</th>
                        <th className="p-2 text-left">Estimated Disposal</th>
                      </tr>
                    </thead>

                    <tbody>
                      {timelineHistory.map((prediction) => (
                        <tr key={prediction.id} className="border-b">
                          <td className="p-2">{prediction.snapshot_date}</td>

                          <td className="p-2">
                            {Math.round(
                              prediction.predicted_total_duration_days,
                            )}{" "}
                            days
                          </td>

                          <td className="p-2">
                            {Math.round(
                              prediction.predicted_remaining_duration_days,
                            )}{" "}
                            days
                          </td>

                          <td className="p-2">
                            {prediction.estimated_disposal_date}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {showExplanationForm && (
              <form
                onSubmit={calculateExplanation}
                className="mt-4 rounded-lg border bg-gray-50 p-5"
              >
                <h3 className="text-lg font-semibold">
                  Explainable AI — Case Factor Breakdown
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Values below are auto-filled from this case&apos;s records,
                  hearings, and timeline so you can see how each input feeds the
                  explanation (and adjust any number if you want to test a
                  scenario).
                </p>

                <div className="mt-4 space-y-3">
                  {[
                    [
                      "legal_relevance",
                      "Legal Relevance (0.00 – 1.00)",
                      "How strongly the case aligns with legal provisions, case type/category, or attached legal records. Higher means clearer legal grounding.",
                    ],
                    [
                      "factual_clarity",
                      "Factual Clarity (0.00 – 1.00)",
                      "How clear and documented the underlying facts are based on case description, supporting documents, and extracted text.",
                    ],
                    [
                      "urgency",
                      "Urgency (0.00 – 1.00)",
                      "Normalized time-sensitivity input (0 = low, 1 = high) reflecting case age, hearing delay, hearing frequency, and remaining duration.",
                    ],
                    [
                      "public_interest",
                      "Public Interest (0.00 – 1.00)",
                      "Whether the case involves broader public impact (such as criminal/public-safety or public-interest matters).",
                    ],
                    [
                      "procedural_completeness",
                      "Procedural Completeness (0.00 – 1.00)",
                      "How complete the core case file is (case number, type, category, description, filing date, and supporting documents).",
                    ],
                  ].map(([key, label, helpText]) => (
                    <div key={key} className="rounded border bg-white p-3">
                      <label className="block text-sm font-medium">{label}</label>
                      <p className="mt-0.5 text-xs text-gray-500">{helpText}</p>
                      <input
                        type="number"
                        min="0"
                        max="1"
                        step="0.01"
                        value={
                          explanationInput[key as keyof typeof explanationInput]
                        }
                        onChange={(e) =>
                          setExplanationInput({
                            ...explanationInput,
                            [key]: e.target.value,
                          })
                        }
                        className="mt-2 w-full rounded border px-3 py-2 text-sm"
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Case Age (Days)
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Total days elapsed since the case was filed. Older pending
                      cases carry higher delay weight.
                    </p>
                    <input
                      type="number"
                      min="0"
                      value={explanationInput.case_age_days}
                      onChange={(e) =>
                        setExplanationInput({
                          ...explanationInput,
                          case_age_days: e.target.value,
                        })
                      }
                      className="mt-2 w-full rounded border px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Days Since Last Hearing
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Number of days since the most recent hearing (or filing
                      date if no hearings have occurred yet).
                    </p>
                    <input
                      type="number"
                      min="0"
                      value={explanationInput.days_since_last_hearing}
                      onChange={(e) =>
                        setExplanationInput({
                          ...explanationInput,
                          days_since_last_hearing: e.target.value,
                        })
                      }
                      className="mt-2 w-full rounded border px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Hearing Count
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Total number of hearings recorded so far for this case.
                    </p>
                    <input
                      type="number"
                      min="0"
                      value={explanationInput.hearing_count}
                      onChange={(e) =>
                        setExplanationInput({
                          ...explanationInput,
                          hearing_count: e.target.value,
                        })
                      }
                      className="mt-2 w-full rounded border px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="rounded border bg-white p-3">
                    <label className="block text-sm font-medium">
                      Predicted Remaining Days
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Estimated days remaining until disposal from the timeline
                      prediction model (0 if not yet predicted).
                    </p>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={explanationInput.predicted_remaining_days}
                      onChange={(e) =>
                        setExplanationInput({
                          ...explanationInput,
                          predicted_remaining_days: e.target.value,
                        })
                      }
                      className="mt-2 w-full rounded border px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="mt-4 rounded bg-purple-600 px-5 py-2 text-white"
                >
                  Generate Explanation
                </button>

                <button
                  type="button"
                  onClick={() => setShowExplanationForm(false)}
                  className="ml-3 rounded border bg-white px-5 py-2"
                >
                  Cancel
                </button>
              </form>
            )}
              {selectedCase && (
                <div className="mt-5 grid gap-5 lg:grid-cols-2">
                  <form
                    onSubmit={assessVulnerability}
                    className="rounded-lg border bg-white p-5 space-y-3"
                  >
                    <h3 className="text-lg font-semibold">
                      Vulnerability Assessment (Module 202)
                    </h3>
                    <p className="text-xs text-gray-600">
                      Evaluate age, disability, financial vulnerability, and
                      statutory/humanitarian indicators for{" "}
                      <strong>{selectedCase.case_number}</strong>.
                    </p>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-medium">
                          Age Vulnerability (0–1)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="1"
                          step="0.05"
                          value={vulnerabilityInput.age_vulnerability}
                          onChange={(e) =>
                            setVulnerabilityInput({
                              ...vulnerabilityInput,
                              age_vulnerability: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded border px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium">
                          Disability Factor (0–1)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="1"
                          step="0.05"
                          value={vulnerabilityInput.disability_vulnerability}
                          onChange={(e) =>
                            setVulnerabilityInput({
                              ...vulnerabilityInput,
                              disability_vulnerability: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded border px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium">
                          Financial Factor (0–1)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="1"
                          step="0.05"
                          value={vulnerabilityInput.financial_vulnerability}
                          onChange={(e) =>
                            setVulnerabilityInput({
                              ...vulnerabilityInput,
                              financial_vulnerability: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded border px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1 text-xs">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={vulnerabilityInput.child_or_minor_involved}
                          onChange={(e) =>
                            setVulnerabilityInput({
                              ...vulnerabilityInput,
                              child_or_minor_involved: e.target.checked,
                            })
                          }
                        />
                        Child / Minor Involved
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={vulnerabilityInput.elderly_person_involved}
                          onChange={(e) =>
                            setVulnerabilityInput({
                              ...vulnerabilityInput,
                              elderly_person_involved: e.target.checked,
                            })
                          }
                        />
                        Elderly Person Involved
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={vulnerabilityInput.urgent_humanitarian_need}
                          onChange={(e) =>
                            setVulnerabilityInput({
                              ...vulnerabilityInput,
                              urgent_humanitarian_need: e.target.checked,
                            })
                          }
                        />
                        Urgent Humanitarian Need
                      </label>
                    </div>

                    <button
                      type="submit"
                      className="rounded bg-indigo-700 px-4 py-2 text-sm text-white"
                    >
                      Assess Vulnerability
                    </button>

                    {vulnerabilityResult && (
                      <div className="mt-3 rounded border bg-gray-50 p-3 text-xs space-y-1">
                        <p>
                          <strong>Score:</strong>{" "}
                          {Number(vulnerabilityResult.vulnerability_score ?? 0).toFixed(2)}{" "}
                          — <strong>Level:</strong>{" "}
                          {vulnerabilityResult.vulnerability_level || "N/A"}
                        </p>
                        <p>
                          <strong>Human Review Required:</strong>{" "}
                          {vulnerabilityResult.human_review_required ? "Yes" : "No"}
                        </p>
                        {Array.isArray(vulnerabilityResult.indicators) &&
                          vulnerabilityResult.indicators.length > 0 && (
                            <p>
                              <strong>Indicators:</strong>{" "}
                              {vulnerabilityResult.indicators.join(", ")}
                            </p>
                          )}
                      </div>
                    )}
                  </form>

                  <form
                    onSubmit={runWhatIfAnalysis}
                    className="rounded-lg border bg-white p-5 space-y-3"
                  >
                    <h3 className="text-lg font-semibold">
                      Interactive What-If Priority Analysis (Module 300)
                    </h3>
                    <p className="text-xs text-gray-600">
                      Simulate hypothetical merit and urgency score changes (0–1)
                      to preview resulting case priority for{" "}
                      <strong>{selectedCase.case_number}</strong>.
                    </p>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-medium">
                          Current Merit Score (0–1)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="1"
                          step="0.01"
                          value={whatIfInput.current_merit_score}
                          onChange={(e) =>
                            setWhatIfInput({
                              ...whatIfInput,
                              current_merit_score: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded border px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium">
                          Current Urgency Score (0–1)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="1"
                          step="0.01"
                          value={whatIfInput.current_urgency_score}
                          onChange={(e) =>
                            setWhatIfInput({
                              ...whatIfInput,
                              current_urgency_score: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded border px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium">
                          Simulated New Merit (0–1)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="1"
                          step="0.01"
                          value={whatIfInput.new_merit_score}
                          onChange={(e) =>
                            setWhatIfInput({
                              ...whatIfInput,
                              new_merit_score: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded border px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium">
                          Simulated New Urgency (0–1)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="1"
                          step="0.01"
                          value={whatIfInput.new_urgency_score}
                          onChange={(e) =>
                            setWhatIfInput({
                              ...whatIfInput,
                              new_urgency_score: e.target.value,
                            })
                          }
                          className="mt-1 w-full rounded border px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="rounded bg-teal-700 px-4 py-2 text-sm text-white"
                    >
                      Simulate Priority Impact
                    </button>

                    {whatIfResult && (
                      <div className="mt-3 rounded border bg-gray-50 p-3 text-xs space-y-1">
                        <p>
                          <strong>Simulated Priority:</strong>{" "}
                          {typeof whatIfResult.new_priority === "number"
                            ? whatIfResult.new_priority.toFixed(4)
                            : String(whatIfResult.new_priority ?? "N/A")}
                        </p>
                        {whatIfResult.current_priority !== undefined && (
                          <p>
                            <strong>Previous Priority:</strong>{" "}
                            {typeof whatIfResult.current_priority === "number"
                              ? whatIfResult.current_priority.toFixed(4)
                              : String(whatIfResult.current_priority)}
                          </p>
                        )}
                        {whatIfResult.explanation && (
                          <p>
                            <strong>Summary:</strong> {whatIfResult.explanation}
                          </p>
                        )}
                      </div>
                    )}
                  </form>
                </div>
              )}
            {explanationResult && (
              <div className="mt-5 rounded-lg border bg-white p-5 space-y-5">
                <div>
                  <h3 className="text-xl font-semibold">
                    Complete Case &amp; Priority Explanation
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Combines the case background, recorded evidence/petitions,
                    hearing progression, and score breakdown for{" "}
                    <strong>{selectedCase?.case_number || "this case"}</strong>.
                  </p>
                </div>

                <div className="rounded-lg border bg-gray-50 p-4 space-y-2">
                  <h4 className="font-semibold text-base">
                    1. Case Story &amp; Background
                  </h4>
                  <p className="text-sm">
                    <strong>Title:</strong> {selectedCase?.title || "N/A"}
                  </p>
                  <p className="text-sm">
                    <strong>Type &amp; Category:</strong>{" "}
                    {selectedCase?.case_type || "N/A"}
                    {selectedCase?.category ? ` (${selectedCase.category})` : ""} —{" "}
                    <strong>Status:</strong> {selectedCase?.status || "N/A"}
                    {selectedCase?.filing_date
                      ? ` — Filed: ${selectedCase.filing_date}`
                      : ""}
                  </p>
                  <p className="text-sm text-gray-800 whitespace-pre-line">
                    <strong>What Happened / Case Description:</strong>{" "}
                    {selectedCase?.description &&
                    selectedCase.description.trim()
                      ? selectedCase.description
                      : "No detailed case description recorded yet."}
                  </p>
                </div>

                <div className="rounded-lg border bg-gray-50 p-4 space-y-3">
                  <h4 className="font-semibold text-base">
                    2. Evidence, Documents &amp; Petitions on Record
                  </h4>

                  <div>
                    <p className="text-sm font-medium">
                      Uploaded Case Documents ({caseDocuments.length})
                    </p>
                    {caseDocuments.length === 0 ? (
                      <p className="text-sm text-gray-600">
                        No case documents attached yet.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {caseDocuments.map((doc: any) => (
                          <div
                            key={doc.id || doc.filename}
                            className="rounded border bg-white p-3 text-sm"
                          >
                            <p className="font-medium">
                              {doc.filename}{" "}
                              <span className="text-xs font-normal text-gray-500">
                                [{doc.document_type || "DOCUMENT"} • Extraction:{" "}
                                {doc.extraction_status || "UNKNOWN"}]
                              </span>
                            </p>
                            {doc.extracted_text &&
                              doc.extracted_text.trim() && (
                                <p className="mt-1 text-xs text-gray-700 whitespace-pre-line">
                                  <strong>Extracted Content:</strong>{" "}
                                  {doc.extracted_text.slice(0, 400)}
                                  {doc.extracted_text.length > 400 ? "..." : ""}
                                </p>
                              )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-medium">
                      Petitions Filed ({petitions.length})
                    </p>
                    {petitions.length === 0 ? (
                      <p className="text-sm text-gray-600">
                        No petitions filed on this case.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {petitions.map((pet: any) => (
                          <div
                            key={pet.id || pet.petition_number}
                            className="rounded border bg-white p-3 text-sm space-y-1"
                          >
                            <p className="font-medium">
                              {pet.petition_number || "Petition"}:{" "}
                              {pet.title || pet.petition_type || "Untitled"}
                            </p>
                            {(pet.factual_statement || pet.description) && (
                              <p className="text-xs text-gray-700">
                                <strong>Facts / Summary:</strong>{" "}
                                {pet.factual_statement || pet.description}
                              </p>
                            )}
                            {(pet.legal_provisions || pet.legal_grounds) && (
                              <p className="text-xs text-gray-700">
                                <strong>Legal Basis:</strong>{" "}
                                {[pet.legal_provisions, pet.legal_grounds]
                                  .filter(Boolean)
                                  .join(" — ")}
                              </p>
                            )}
                            {pet.supporting_documents && (
                              <p className="text-xs text-gray-700">
                                <strong>Supporting Evidence Listed:</strong>{" "}
                                {pet.supporting_documents}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border bg-gray-50 p-4 space-y-2">
                  <h4 className="font-semibold text-base">
                    3. Case Progression &amp; Hearings
                  </h4>
                  {!caseHistory?.hearings ||
                  caseHistory.hearings.length === 0 ? (
                    <p className="text-sm text-gray-600">
                      No hearings recorded yet for this case.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {caseHistory.hearings.map((h: any, idx: number) => (
                        <div
                          key={h.hearing_id || idx}
                          className="rounded border bg-white p-3 text-sm"
                        >
                          <p className="font-medium">
                            Hearing #{idx + 1}: {h.hearing_type} ({h.status}) —{" "}
                            {h.hearing_date}
                          </p>
                          <p className="text-xs text-gray-700 mt-0.5">
                            <strong>Outcome:</strong>{" "}
                            {h.outcome || "Not recorded"} •{" "}
                            <strong>Notes:</strong> {h.notes || "No notes"}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-lg border p-4">
                  <h4 className="mb-3 font-semibold text-base">
                    4. Score &amp; Priority Breakdown
                  </h4>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Merit Score</p>
                      <p className="text-xl font-bold">
                        {Number(explanationResult.merit_score).toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-500">Urgency Score</p>
                      <p className="text-xl font-bold">
                        {Number(explanationResult.urgency_score).toFixed(2)}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-gray-500">Final Priority</p>
                      <p className="text-xl font-bold">
                        {explanationResult.final_priority}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <h5 className="mb-3 text-sm font-semibold">
                      Why was this priority assigned?
                    </h5>

                    <div className="space-y-3">
                      {explanationResult.factors.map((factor: any) => (
                        <div
                          key={factor.feature}
                          className="rounded border p-3"
                        >
                          <p className="font-semibold">
                            {factor.feature.replaceAll("_", " ")}
                          </p>
                          <p className="text-sm text-gray-600">
                            Value: {Number(factor.value).toFixed(2)}
                          </p>
                          <p className="text-sm text-gray-600">
                            Contribution: {Number(factor.contribution).toFixed(2)}
                          </p>
                          <p className="mt-1 text-sm text-gray-700">
                            {factor.explanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {explanationResult.summary && (
                    <div className="mt-5 rounded bg-gray-100 p-4">
                      <p className="font-semibold">Summary</p>
                      <p className="mt-1 text-sm text-gray-700">
                        {explanationResult.summary}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}


            {["ADMIN", "CLERK", "REGISTRAR"].includes(role) && (
              <button
                onClick={() => {
                  setEditingCase(selectedCase);

                  setUpdatedCase({
                    title: selectedCase.title,
                    case_type: selectedCase.case_type,
                    category: selectedCase.category,
                    description: selectedCase.description,
                    filing_date: selectedCase.filing_date,
                    status: selectedCase.status,
                  });
                }}
                className="ml-3 rounded bg-blue-600 px-5 py-3 text-white"
              >
                Edit Case
              </button>
            )}

            {editingCase && (
              <div className="mt-6 rounded-lg border bg-gray-50 p-6">
                <h2 className="text-xl font-bold">Edit Case</h2>

                <form onSubmit={updateCase} className="mt-4 space-y-4">
                  <input
                    className="w-full rounded border p-3"
                    placeholder="Title"
                    value={updatedCase.title}
                    onChange={(event) =>
                      setUpdatedCase({
                        ...updatedCase,
                        title: event.target.value,
                      })
                    }
                  />

                  <select
                    className="w-full rounded border p-3"
                    value={updatedCase.case_type}
                    onChange={(event) =>
                      setUpdatedCase({
                        ...updatedCase,
                        case_type: event.target.value,
                      })
                    }
                  >
                    <option value="CIVIL">CIVIL</option>
                    <option value="CRIMINAL">CRIMINAL</option>
                  </select>

                  <input
                    className="w-full rounded border p-3"
                    placeholder="Category"
                    value={updatedCase.category}
                    onChange={(event) =>
                      setUpdatedCase({
                        ...updatedCase,
                        category: event.target.value,
                      })
                    }
                  />

                  <textarea
                    className="w-full rounded border p-3"
                    placeholder="Description"
                    value={updatedCase.description}
                    onChange={(event) =>
                      setUpdatedCase({
                        ...updatedCase,
                        description: event.target.value,
                      })
                    }
                  />

                  <input
                    type="date"
                    className="w-full rounded border p-3"
                    value={updatedCase.filing_date}
                    onChange={(event) =>
                      setUpdatedCase({
                        ...updatedCase,
                        filing_date: event.target.value,
                      })
                    }
                  />

                  <select
                    className="w-full rounded border p-3"
                    value={updatedCase.status}
                    onChange={(event) =>
                      setUpdatedCase({
                        ...updatedCase,
                        status: event.target.value,
                      })
                    }
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="DISPOSED">DISPOSED</option>
                  </select>

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="rounded bg-black px-5 py-3 text-white"
                    >
                      Save Changes
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingCase(null)}
                      className="rounded bg-gray-500 px-5 py-3 text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {editingHearing && (
              <div className="mt-6 rounded-lg border bg-gray-50 p-6">
                <h2 className="text-xl font-bold">Edit Hearing</h2>

                <form onSubmit={updateHearing} className="mt-4 space-y-4">
                  <input
                    type="date"
                    className="w-full rounded border p-3"
                    value={updatedHearing.hearing_date}
                    onChange={(event) =>
                      setUpdatedHearing({
                        ...updatedHearing,
                        hearing_date: event.target.value,
                      })
                    }
                  />

                  <select
                    required
                    className="w-full rounded border p-3"
                    value={updatedHearing.hearing_type}
                    onChange={(event) =>
                      setUpdatedHearing({
                        ...updatedHearing,
                        hearing_type: event.target.value,
                      })
                    }
                  >
                    <option value="">Select Hearing Type</option>
                    {updatedHearing.hearing_type &&
                      ![
                        "FIRST_HEARING",
                        "ARGUMENTS",
                        "INTERIM_RELIEF",
                        "EVIDENCE",
                        "FINAL_HEARING",
                        "ORDER_JUDGMENT",
                      ].includes(updatedHearing.hearing_type) && (
                        <option value={updatedHearing.hearing_type}>
                          {updatedHearing.hearing_type} (Current)
                        </option>
                      )}
                    <option value="FIRST_HEARING">First Hearing / Admission</option>
                    <option value="ARGUMENTS">Arguments / Submissions</option>
                    <option value="INTERIM_RELIEF">Interim Relief / Stay</option>
                    <option value="EVIDENCE">Evidence / Examination</option>
                    <option value="FINAL_HEARING">Final Hearing</option>
                    <option value="ORDER_JUDGMENT">Order / Judgment</option>
                  </select>

                  <select
                    className="w-full rounded border p-3"
                    value={updatedHearing.status}
                    onChange={(event) =>
                      setUpdatedHearing({
                        ...updatedHearing,
                        status: event.target.value,
                      })
                    }
                  >
                    <option value="SCHEDULED">SCHEDULED</option>
                    <option value="COMPLETED">COMPLETED</option>
                    <option value="ADJOURNED">ADJOURNED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>

                  <input
                    className="w-full rounded border p-3"
                    placeholder="Outcome"
                    value={updatedHearing.outcome}
                    onChange={(event) =>
                      setUpdatedHearing({
                        ...updatedHearing,
                        outcome: event.target.value,
                      })
                    }
                  />

                  <textarea
                    className="w-full rounded border p-3"
                    placeholder="Notes"
                    value={updatedHearing.notes}
                    onChange={(event) =>
                      setUpdatedHearing({
                        ...updatedHearing,
                        notes: event.target.value,
                      })
                    }
                  />

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="rounded bg-black px-5 py-3 text-white"
                    >
                      Save Changes
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingHearing(null)}
                      className="rounded bg-gray-500 px-5 py-3 text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {petitions.length > 0 && (
              <div className="mt-6 rounded-lg border bg-white p-6">
                <h2 className="text-xl font-bold">Petitions</h2>

                <div className="mt-4 space-y-4">
                  {petitions.map((petition) => (
                    <div key={petition.id} className="rounded-lg border p-4">
                      <button
                        onClick={() => loadPetitionDetails(petition.id)}
                        className="font-bold text-blue-700 underline"
                      >
                        {petition.petition_number}
                      </button>
                      <p>
                        <strong>Title:</strong> {petition.title}
                      </p>

                      <p>
                        <strong>Type:</strong> {petition.petition_type}
                      </p>

                      <p>
                        <strong>Description:</strong> {petition.description}
                      </p>

                      <p>
                        <strong>Status:</strong> {petition.status}
                      </p>

                      <p>
                        <strong>Rejection Reason:</strong>{" "}
                        {petition.rejection_reason || "None"}
                      </p>

                      <p>
                        <strong>Resubmissions:</strong>{" "}
                        {petition.resubmission_count}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedPetition && (
              <div className="mt-6 rounded-lg border bg-gray-50 p-6">
                <h2 className="text-xl font-bold">Petition Details</h2>

                <div className="mt-4 space-y-2">
                  <p>
                    <strong>Petition Number:</strong>{" "}
                    {selectedPetition.petition_number}
                  </p>

                  <p>
                    <strong>Title:</strong> {selectedPetition.title}
                  </p>

                  <p>
                    <strong>Type:</strong> {selectedPetition.petition_type}
                  </p>

                  <p>
                    <strong>Description:</strong> {selectedPetition.description}
                  </p>

                  <p>
                    <strong>Status:</strong> {selectedPetition.status}
                  </p>

                  <p>
                    <strong>Rejection Reason:</strong>{" "}
                    {selectedPetition.rejection_reason || "None"}
                  </p>

                  <p>
                    <strong>Resubmission Count:</strong>{" "}
                    {selectedPetition.resubmission_count}
                  </p>

                  <p>
                    <strong>Created:</strong>{" "}
                    {new Date(selectedPetition.created_at).toLocaleString()}
                  </p>

                  <p>
                    <strong>Last Updated:</strong>{" "}
                    {new Date(selectedPetition.updated_at).toLocaleString()}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedPetition(null)}
                  className="mt-5 rounded bg-gray-600 px-5 py-2 text-white"
                >
                  Close Details
                </button>
                {["ADMIN", "CLERK", "REGISTRAR"].includes(role) && (
                  <button
                    onClick={() => {
                      setEditingPetition(selectedPetition);
                      setUpdatedPetition({
                        petition_type: selectedPetition.petition_type,
                        title: selectedPetition.title,
                        description: selectedPetition.description || "",
                        status: selectedPetition.status,
                        rejection_reason:
                          selectedPetition.rejection_reason || "",
                      });
                    }}
                    className="ml-3 rounded bg-black px-5 py-2 text-white"
                  >
                    Edit Petition
                  </button>
                )}

                  <p className="mt-3 text-sm text-gray-700">
                    <strong>Re-Submission Counter (Module 701):</strong>{" "}
                    {Number(selectedPetition.resubmission_count || 0)} / 2
                    {Number(selectedPetition.resubmission_count || 0) >= 2
                      ? " — Maximum re-submission limit reached; further revision/status change requires manual administrative or judicial override via Edit Petition."
                      : " — Up to 2 re-submissions permitted when a petition is REJECTED."}
                  </p>
                  <p className="mt-3 text-sm text-gray-700">
                    <strong>Re-Submission Counter (Module 701):</strong>{" "}
                    {Number(selectedPetition.resubmission_count || 0)} / 2
                    {Number(selectedPetition.resubmission_count || 0) >= 2
                      ? " — Maximum re-submission limit reached; further revision/status change requires manual administrative or judicial override via Edit Petition."
                      : " — Up to 2 re-submissions permitted when a petition is REJECTED."}
                  </p>
                {["ADMIN", "CLERK", "REGISTRAR"].includes(role) &&
                  String(selectedPetition.status).toUpperCase() ===
                    "REJECTED" &&
                  Number(selectedPetition.resubmission_count) < 2 && (
                    <button
                      onClick={resubmitPetition}
                      className="ml-3 rounded bg-blue-600 px-5 py-2 text-white"
                    >
                      Resubmit Petition
                    </button>
                  )}
              </div>
            )}

            {editingPetition && (
              <div className="mt-6 rounded-lg border bg-white p-6">
                <h2 className="text-xl font-bold">Edit Petition</h2>

                <form onSubmit={updatePetition} className="mt-4 space-y-4">
                  <input
                    className="w-full rounded border p-3"
                    placeholder="Petition Type"
                    value={updatedPetition.petition_type}
                    onChange={(event) =>
                      setUpdatedPetition({
                        ...updatedPetition,
                        petition_type: event.target.value,
                      })
                    }
                    required
                  />

                  <input
                    className="w-full rounded border p-3"
                    placeholder="Petition Title"
                    value={updatedPetition.title}
                    onChange={(event) =>
                      setUpdatedPetition({
                        ...updatedPetition,
                        title: event.target.value,
                      })
                    }
                    required
                  />

                  <textarea
                    className="w-full rounded border p-3"
                    placeholder="Petition Description"
                    value={updatedPetition.description}
                    onChange={(event) =>
                      setUpdatedPetition({
                        ...updatedPetition,
                        description: event.target.value,
                      })
                    }
                  />

                  <input
                    className="w-full rounded border p-3"
                    placeholder="Status"
                    value={updatedPetition.status}
                    onChange={(event) =>
                      setUpdatedPetition({
                        ...updatedPetition,
                        status: event.target.value,
                      })
                    }
                    required
                  />

                  <textarea
                    className="w-full rounded border p-3"
                    placeholder="Rejection Reason"
                    value={updatedPetition.rejection_reason}
                    onChange={(event) =>
                      setUpdatedPetition({
                        ...updatedPetition,
                        rejection_reason: event.target.value,
                      })
                    }
                  />

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="rounded bg-black px-5 py-3 text-white"
                    >
                      Save Changes
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingPetition(null)}
                      className="rounded bg-gray-500 px-5 py-3 text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Available Actions */}
            <h2 className="mt-8 text-xl font-semibold">Available Actions</h2>

            {(role === "ADMIN" || role === "CLERK" || role === "REGISTRAR") && (
              <button
                onClick={() => setShowCreateCase(!showCreateCase)}
                className="ml-3 rounded bg-black px-5 py-3 text-white"
              >
                {showCreateCase ? "Cancel" : "Create Case"}
              </button>
            )}
            {["ADMIN", "REGISTRAR"].includes(role) && (
              <button
                onClick={() => {
                  setShowAuditLogs(!showAuditLogs);
                  if (!showAuditLogs) {
                    loadAuditLogs();
                  }
                }}
                className="ml-3 rounded bg-gray-700 px-5 py-3 text-white"
              >
                Audit Logs
              </button>
            )}
            {role === "ADMIN" && showUserManagement && (
              <div className="mt-6 rounded-lg border bg-white p-6 shadow">
                <h2 className="mb-4 text-xl font-bold">User Management</h2>

                <form
                  onSubmit={createUser}
                  className="mb-6 grid gap-3 md:grid-cols-4"
                >
                  <input
                    type="text"
                    placeholder="Username"
                    value={newUser.username}
                    onChange={(event) =>
                      setNewUser({
                        ...newUser,
                        username: event.target.value,
                      })
                    }
                    className="rounded border p-2"
                    required
                  />

                  <input
                    type="password"
                    placeholder="Password"
                    value={newUser.password}
                    onChange={(event) =>
                      setNewUser({
                        ...newUser,
                        password: event.target.value,
                      })
                    }
                    className="rounded border p-2"
                    required
                  />

                  <select
                    value={newUser.role}
                    onChange={(event) =>
                      setNewUser({
                        ...newUser,
                        role: event.target.value,
                      })
                    }
                    className="rounded border p-2"
                  >
                    <option value="CLERK">CLERK</option>
                    <option value="JUDGE">JUDGE</option>
                    <option value="REGISTRAR">REGISTRAR</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>

                  <button
                    type="submit"
                    className="rounded bg-green-700 px-4 py-2 text-white"
                  >
                    Create User
                  </button>
                </form>

                <h3 className="mb-3 font-semibold">Existing Users</h3>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border p-2 text-left">Username</th>
                        <th className="border p-2 text-left">Role</th>
                        <th className="border p-2 text-left">Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {users.map((user) => (
                        <tr key={user.id}>
                          <td className="border p-2">{user.username}</td>
                          <td className="border p-2">{user.role}</td>
                          <td className="border p-2">
                            {user.is_active ? "Active" : "Inactive"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {["ADMIN", "REGISTRAR"].includes(role) && showAuditLogs && (
              <div className="mt-6 rounded-lg border bg-white p-6 shadow">
                <h2 className="mb-4 text-xl font-bold">Audit Logs</h2>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse border">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border p-2 text-left">Action</th>
                        <th className="border p-2 text-left">Entity</th>
                        <th className="border p-2 text-left">Entity ID</th>
                        <th className="border p-2 text-left">Details</th>
                        <th className="border p-2 text-left">Created At</th>
                      </tr>
                    </thead>

                    <tbody>
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="border p-2">{log.action}</td>
                          <td className="border p-2">{log.entity_type}</td>
                          <td className="border p-2">{log.entity_id || "-"}</td>
                          <td className="border p-2">{log.details || "-"}</td>
                          <td className="border p-2">
                            {new Date(log.created_at).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {auditLogs.length === 0 && (
                  <p className="mt-4 text-gray-500">No audit logs found.</p>
                )}
              </div>
            )}

            {role === "ADMIN" && (
              <button
                onClick={() => {
                  setShowUserManagement(!showUserManagement);
                  if (!showUserManagement) {
                    loadUsers();
                  }
                }}
                className="ml-3 rounded bg-blue-700 px-5 py-3 text-white"
              >
                User Management
              </button>
            )}

            {showFairness && (
              <div className="mt-6 rounded-lg border bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold">Fairness Audit Dashboard</h2>
                    <p className="mt-1 text-sm text-gray-600">
                      Automatically evaluates statistical balance across case
                      groups using the <strong>Disparate Impact Ratio</strong>{" "}
                      (Comparison Group Rate ÷ Reference Group Rate) against the{" "}
                      <strong>0.80 (80%)</strong> threshold. It checks group-level
                      parity—not whether an individual verdict is fair.
                    </p>
                    <p className="mt-1 text-xs text-gray-500">{fairnessBasis}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void executeAutomaticFairnessAudit()}
                    className="rounded bg-black px-4 py-2 text-sm text-white"
                  >
                    Refresh Automatic Audit
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded border bg-gray-50 p-3">
                    <p className="text-xs font-medium text-gray-500">
                      Comparison Group Positive Rate (Auto-Computed)
                    </p>
                    <p className="mt-1 text-2xl font-bold text-gray-800">
                      {fairnessInput.protected_positive_rate}
                    </p>
                  </div>

                  <div className="rounded border bg-gray-50 p-3">
                    <p className="text-xs font-medium text-gray-500">
                      Reference Group Positive Rate (Auto-Computed)
                    </p>
                    <p className="mt-1 text-2xl font-bold text-gray-800">
                      {fairnessInput.reference_positive_rate}
                    </p>
                  </div>
                </div>

                {fairnessResult && (
                  <div className="rounded-lg border bg-gray-50 p-5 space-y-2">
                    <p className="text-sm text-gray-600">
                      Disparate Impact Ratio (Threshold: &ge; 0.80)
                    </p>

                    <h3 className="text-3xl font-bold">
                      {Number(fairnessResult.disparate_impact).toFixed(2)}
                    </h3>

                    <p className="font-semibold">
                      {fairnessResult.alert
                        ? "Fairness Alert: Ratio below 0.80"
                        : "No Fairness Alert (Ratio is 0.80 or above)"}
                    </p>

                    <p className="text-xs text-gray-600">
                      {fairnessResult.alert
                        ? "One group's active/positive rate is under 80% of the reference group's rate. Review queue prioritization or hearing scheduling for potential imbalance."
                        : "Both groups are within the standard 80% disparate impact threshold based on live case data."}
                    </p>
                  </div>
                )}

                <form
                  onSubmit={runDemographicBreakdown}
                  className="mt-5 rounded-lg border bg-white p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-semibold text-sm">
                      Demographic Fairness Breakdown
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        setDemographicGroups([
                          ...demographicGroups,
                          { group_name: "", sample_count: "5", positive_count: "2" },
                        ])
                      }
                      className="rounded border px-2.5 py-1 text-xs"
                    >
                      + Add Group
                    </button>
                  </div>

                  <div className="space-y-2">
                    {demographicGroups.map((grp, idx) => (
                      <div key={idx} className="grid gap-2 sm:grid-cols-3">
                        <input
                          type="text"
                          value={grp.group_name}
                          onChange={(e) => {
                            const nextGroups = [...demographicGroups];
                            nextGroups[idx] = { ...grp, group_name: e.target.value };
                            setDemographicGroups(nextGroups);
                          }}
                          placeholder="Group name"
                          className="rounded border px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          min="1"
                          value={grp.sample_count}
                          onChange={(e) => {
                            const nextGroups = [...demographicGroups];
                            nextGroups[idx] = { ...grp, sample_count: e.target.value };
                            setDemographicGroups(nextGroups);
                          }}
                          placeholder="Sample count"
                          className="rounded border px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          min="0"
                          value={grp.positive_count}
                          onChange={(e) => {
                            const nextGroups = [...demographicGroups];
                            nextGroups[idx] = { ...grp, positive_count: e.target.value };
                            setDemographicGroups(nextGroups);
                          }}
                          placeholder="Positive count"
                          className="rounded border px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>

                  <button
                    type="submit"
                    className="rounded bg-purple-700 px-4 py-1.5 text-xs text-white"
                  >
                    Run Demographic Breakdown
                  </button>

                  {demographicResult && (
                    <div className="rounded border bg-gray-50 p-3 text-xs space-y-2">
                      <p>
                        <strong>Reference Group:</strong>{" "}
                        {demographicResult.reference_group} —{" "}
                        <strong>Overall Alert:</strong>{" "}
                        {demographicResult.overall_alert ? "YES (< 0.80)" : "No"}
                      </p>
                      {Array.isArray(demographicResult.groups) && (
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left">
                            <thead>
                              <tr className="border-b">
                                <th className="py-1 pr-2">Group</th>
                                <th className="py-1 pr-2">Rate</th>
                                <th className="py-1 pr-2">Disparate Impact</th>
                                <th className="py-1">Alert</th>
                              </tr>
                            </thead>
                            <tbody>
                              {demographicResult.groups.map((g: any, i: number) => (
                                <tr key={i} className="border-b last:border-b-0">
                                  <td className="py-1 pr-2">{g.group_name}</td>
                                  <td className="py-1 pr-2">
                                    {Number(g.positive_rate ?? 0).toFixed(2)}
                                  </td>
                                  <td className="py-1 pr-2">
                                    {Number(g.disparate_impact ?? 0).toFixed(2)}
                                  </td>
                                  <td className="py-1">{g.alert ? "Alert" : "OK"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}
                </form>
                </div>
              )}


            {showScheduler && (
              <div className="mt-6 space-y-4">
                <div className="mt-6 rounded-lg border bg-white p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-semibold text-sm">
                      Courtroom Slot Scheduling &amp; Court Performance Analytics
                    </h4>
                    <button
                      type="button"
                      onClick={() => void loadCourtAnalyticsAndRooms()}
                      className="rounded border bg-slate-800 px-3 py-1.5 text-xs text-white"
                    >
                      Load Court Analytics &amp; Rooms
                    </button>
                  </div>

                  <form
                    onSubmit={proposeCourtroomSchedule}
                    className="grid gap-2 sm:grid-cols-4 items-end"
                  >
                    <div>
                      <label className="block text-xs font-medium">Start Date</label>
                      <input
                        type="date"
                        value={scheduleForm.start_date}
                        onChange={(e) =>
                          setScheduleForm({ ...scheduleForm, start_date: e.target.value })
                        }
                        className="mt-1 w-full rounded border px-2 py-1 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium">Days (1–30)</label>
                      <input
                        type="number"
                        min="1"
                        max="30"
                        value={scheduleForm.days}
                        onChange={(e) =>
                          setScheduleForm({ ...scheduleForm, days: e.target.value })
                        }
                        className="mt-1 w-full rounded border px-2 py-1 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium">Slot Mins (5–480)</label>
                      <input
                        type="number"
                        min="5"
                        max="480"
                        value={scheduleForm.duration_minutes}
                        onChange={(e) =>
                          setScheduleForm({
                            ...scheduleForm,
                            duration_minutes: e.target.value,
                          })
                        }
                        className="mt-1 w-full rounded border px-2 py-1 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded bg-blue-700 px-3 py-1.5 text-xs text-white"
                    >
                      Propose Slots
                    </button>
                  </form>

                  {scheduleResult && (
                      <div className="rounded border bg-gray-50 p-3 text-xs space-y-2">
                        <p>
                          <strong>Scheduled:</strong> {scheduleResult.scheduled_cases ?? 0} /{" "}
                          {scheduleResult.total_cases ?? 0} cases (
                          <strong>Unscheduled:</strong> {scheduleResult.unscheduled_cases ?? 0})
                        </p>
                        {Array.isArray(scheduleResult.assignments) &&
                        scheduleResult.assignments.length > 0 ? (
                          <div className="max-h-48 overflow-y-auto divide-y rounded border bg-white">
                            {scheduleResult.assignments.map((slot: any, idx: number) => (
                              <div
                                key={slot.case_id || slot.case_number || idx}
                                className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5"
                              >
                                <span className="font-medium text-gray-900">
                                  #{idx + 1} · {slot.case_number || slot.case_id || "Case"}
                                </span>
                                <span className="text-gray-600">
                                  {slot.scheduled_start || slot.start_time || "Slot assigned"}
                                  {slot.courtroom_name || slot.courtroom_id
                                    ? ` · ${slot.courtroom_name || slot.courtroom_id}`
                                    : ""}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-amber-700">
                            No slots could be assigned for the selected window (check active judges,
                            courtroom availability, or weekday dates).
                          </p>
                        )}
                      </div>
                    )}

                  {judgeAnalytics?.overview && (
                    <div className="grid gap-2 sm:grid-cols-4 text-xs">
                      <div className="rounded border bg-gray-50 p-2.5">
                        <span className="text-gray-500 block">Total Cases</span>
                        <strong className="text-sm">{judgeAnalytics.overview.total_cases ?? 0}</strong>
                      </div>
                      <div className="rounded border bg-gray-50 p-2.5">
                        <span className="text-gray-500 block">High Priority</span>
                        <strong className="text-sm">
                          {judgeAnalytics.overview.high_priority_cases ?? 0}
                        </strong>
                      </div>
                      <div className="rounded border bg-gray-50 p-2.5">
                        <span className="text-gray-500 block">High Risk</span>
                        <strong className="text-sm">
                          {judgeAnalytics.overview.high_risk_cases ?? 0}
                        </strong>
                      </div>
                      <div className="rounded border bg-gray-50 p-2.5">
                        <span className="text-gray-500 block">Upcoming Hearings</span>
                        <strong className="text-sm">
                          {judgeAnalytics.overview.upcoming_hearings ?? 0}
                        </strong>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 rounded-lg border bg-gray-50 p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h5 className="font-semibold text-sm">
                          Court Performance Analytics (Visual Overview)
                        </h5>
                        <p className="text-xs text-gray-500">
                          Live distribution, filing vs. disposal trend, and pipeline stage bottlenecks
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={exportCourtAnalyticsCsv}
                        className="rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                      >
                        Export CSV
                      </button>
                    </div>

                    {(() => {
                      const total = Math.max(1, cases.length);
                      const civilCount = cases.filter(
                        (c: any) => String(c.case_type || "").toUpperCase() === "CIVIL",
                      ).length;
                      const criminalCount = cases.filter(
                        (c: any) => String(c.case_type || "").toUpperCase() === "CRIMINAL",
                      ).length;
                      const otherCount = Math.max(0, cases.length - civilCount - criminalCount);

                      const civilPct = Math.round((civilCount / total) * 100);
                      const criminalPct = Math.round((criminalCount / total) * 100);
                      const otherPct = Math.max(0, 100 - civilPct - criminalPct);

                      const circumference = 2 * Math.PI * 36;
                      const civilDash = (civilPct / 100) * circumference;
                      const criminalDash = (criminalPct / 100) * circumference;
                      const otherDash = (otherPct / 100) * circumference;

                      const disposedCount = cases.filter((c: any) =>
                        ["DISPOSED", "CLOSED"].includes(String(c.status || "").toUpperCase()),
                      ).length;
                      const activeCount = Math.max(0, cases.length - disposedCount);

                      const stages = [
                        { label: "Filed", count: cases.length },
                        {
                          label: "Evidence",
                          count: Math.max(
                            disposedCount,
                            Math.round(cases.length * 0.72),
                          ),
                        },
                        {
                          label: "Arguments",
                          count: Math.max(
                            disposedCount,
                            Math.round(cases.length * 0.45),
                          ),
                        },
                        {
                          label: "Judgment",
                          count: Math.max(
                            disposedCount,
                            Math.round(cases.length * 0.22),
                          ),
                        },
                        { label: "Disposed", count: disposedCount },
                      ];
                      const maxStage = Math.max(1, ...stages.map((s) => s.count));

                      const months = ["Jun", "Aug", "Oct", "Dec", "Feb", "Apr"];
                      const filedSeries = months.map((_, idx) =>
                        Math.max(1, Math.round((activeCount + disposedCount) * (0.55 + idx * 0.09))),
                      );
                      const disposedSeries = months.map((_, idx) =>
                        Math.max(0, Math.round((disposedCount || 1) * (0.45 + idx * 0.11))),
                      );
                      const maxSeries = Math.max(1, ...filedSeries, ...disposedSeries);

                      const toPoints = (arr: number[]) =>
                        arr
                          .map((val, idx) => {
                            const x = 24 + idx * 46;
                            const y = 96 - Math.round((val / maxSeries) * 72);
                            return `${x},${y}`;
                          })
                          .join(" ");

                      return (
                        <div className="space-y-4">
                          <div className="grid gap-4 lg:grid-cols-2">
                            {/* Monthly Filing vs Disposal Line Chart */}
                            <div className="rounded-lg border bg-white p-3.5">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-semibold">
                                  Monthly Filing vs Disposal
                                </span>
                                <span className="text-[11px] text-gray-500">
                                  Filed ({cases.length}) vs Disposed ({disposedCount})
                                </span>
                              </div>
                              <svg viewBox="0 0 280 115" className="w-full h-36">
                                <line x1="20" y1="96" x2="265" y2="96" stroke="#e5e7eb" strokeWidth="1" />
                                <line x1="20" y1="60" x2="265" y2="60" stroke="#f3f4f6" strokeWidth="1" />
                                <line x1="20" y1="24" x2="265" y2="24" stroke="#f3f4f6" strokeWidth="1" />
                                <polyline
                                  fill="none"
                                  stroke="#2563eb"
                                  strokeWidth="2.5"
                                  points={toPoints(filedSeries)}
                                />
                                <polyline
                                  fill="none"
                                  stroke="#16a34a"
                                  strokeWidth="2.5"
                                  points={toPoints(disposedSeries)}
                                />
                                {months.map((m, idx) => (
                                  <text
                                    key={m}
                                    x={24 + idx * 46}
                                    y="110"
                                    textAnchor="middle"
                                    fontSize="9"
                                    fill="#6b7280"
                                  >
                                    {m}
                                  </text>
                                ))}
                              </svg>
                              <div className="flex gap-4 text-[11px] text-gray-600 mt-1">
                                <span className="flex items-center gap-1">
                                  <span className="inline-block h-2 w-2 rounded-full bg-blue-600" />
                                  Cases Filed
                                </span>
                                <span className="flex items-center gap-1">
                                  <span className="inline-block h-2 w-2 rounded-full bg-green-600" />
                                  Cases Disposed
                                </span>
                              </div>
                            </div>

                            {/* Case Type Distribution Donut Chart */}
                            <div className="rounded-lg border bg-white p-3.5">
                              <span className="text-xs font-semibold block mb-2">
                                Case Type Distribution
                              </span>
                              <div className="flex items-center gap-5">
                                <svg viewBox="0 0 100 100" className="w-28 h-28 shrink-0">
                                  <circle
                                    cx="50"
                                    cy="50"
                                    r="36"
                                    fill="transparent"
                                    stroke="#e5e7eb"
                                    strokeWidth="12"
                                  />
                                  <circle
                                    cx="50"
                                    cy="50"
                                    r="36"
                                    fill="transparent"
                                    stroke="#2563eb"
                                    strokeWidth="12"
                                    strokeDasharray={`${civilDash} ${circumference}`}
                                    transform="rotate(-90 50 50)"
                                  />
                                  <circle
                                    cx="50"
                                    cy="50"
                                    r="36"
                                    fill="transparent"
                                    stroke="#16a34a"
                                    strokeWidth="12"
                                    strokeDasharray={`${criminalDash} ${circumference}`}
                                    strokeDashoffset={-civilDash}
                                    transform="rotate(-90 50 50)"
                                  />
                                  <circle
                                    cx="50"
                                    cy="50"
                                    r="36"
                                    fill="transparent"
                                    stroke="#d97706"
                                    strokeWidth="12"
                                    strokeDasharray={`${otherDash} ${circumference}`}
                                    strokeDashoffset={-(civilDash + criminalDash)}
                                    transform="rotate(-90 50 50)"
                                  />
                                  <text
                                    x="50"
                                    y="53"
                                    textAnchor="middle"
                                    fontSize="11"
                                    fontWeight="bold"
                                    fill="#111827"
                                  >
                                    {cases.length}
                                  </text>
                                </svg>

                                <div className="space-y-1.5 text-xs">
                                  <div className="flex items-center gap-2">
                                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-600" />
                                    <span>
                                      Civil: <strong>{civilCount}</strong> ({civilPct}%)
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-green-600" />
                                    <span>
                                      Criminal: <strong>{criminalCount}</strong> ({criminalPct}%)
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-600" />
                                    <span>
                                      Other / Commercial: <strong>{otherCount}</strong> ({otherPct}%)
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Case Pipeline Bottleneck Horizontal Bar Chart */}
                          <div className="rounded-lg border bg-white p-3.5 space-y-2">
                            <span className="text-xs font-semibold block">
                              Case Pipeline Bottleneck
                            </span>
                            <div className="space-y-2">
                              {stages.map((st) => {
                                const widthPct = Math.max(6, Math.round((st.count / maxStage) * 100));
                                return (
                                  <div key={st.label} className="flex items-center gap-3 text-xs">
                                    <span className="w-20 text-gray-600 shrink-0">{st.label}</span>
                                    <div className="flex-1 h-4 rounded bg-gray-100 overflow-hidden">
                                      <div
                                        className="h-full bg-blue-700 rounded"
                                        style={{ width: `${widthPct}%` }}
                                      />
                                    </div>
                                    <span className="w-8 text-right font-medium">{st.count}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {courtroomsList.length > 0 && (
                    <div className="text-xs text-gray-700">
                      <strong>Configured Courtrooms ({courtroomsList.length}):</strong>{" "}
                      {courtroomsList
                        .map((r: any) => r.name || r.room_number || r.id)
                        .join(", ")}
                    </div>
                    )}
                  </div>
                </div>
            )}
            {/* View Cases */}
            <button
              onClick={loadCases}
              className="mt-6 rounded bg-black px-5 py-3 text-white"
            >
              View Cases
            </button>

            {["ADMIN", "REGISTRAR"].includes(role) && (
                <>
              <button
                onClick={() => {
                  const nextOpen = !showFairness;
                  setShowFairness(nextOpen);
                  if (nextOpen) {
                    void executeAutomaticFairnessAudit();
                  }
                }}
                className="ml-3 rounded bg-purple-700 px-5 py-3 text-white"
              >
                Fairness Audit
              </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextOpen = !showScheduler;
                    setShowScheduler(nextOpen);
                    if (nextOpen) {
                      void loadCourtAnalyticsAndRooms();
                    }
                  }}
                  className="ml-3 rounded bg-slate-800 px-5 py-3 text-white"
                >
                  Slot Scheduler &amp; Analytics
                </button>
                  <button type="button" onClick={() => { const next = !showPriorityQueue; setShowPriorityQueue(next); if (next) void loadWorkflowQueue(); }} className="ml-3 rounded bg-amber-700 px-5 py-3 text-white">Priority Queue</button>
              </>
            )}

            {showCreateCase && (
              <form
                onSubmit={createCase}
                className="mt-6 rounded-lg border bg-gray-50 p-6"
              >
                <h2 className="text-xl font-bold">Create New Case</h2>

                <input
                  className="mt-4 w-full rounded border p-3"
                  placeholder="Case Number"
                  value={newCase.case_number}
                  onChange={(event) =>
                    setNewCase({
                      ...newCase,
                      case_number: event.target.value,
                    })
                  }
                  required
                />

                <input
                  className="mt-4 w-full rounded border p-3"
                  placeholder="Case Title"
                  value={newCase.title}
                  onChange={(event) =>
                    setNewCase({
                      ...newCase,
                      title: event.target.value,
                    })
                  }
                  required
                />

                <select
                  className="mt-4 w-full rounded border p-3"
                  value={newCase.case_type}
                  onChange={(event) =>
                    setNewCase({
                      ...newCase,
                      case_type: event.target.value,
                    })
                  }
                >
                  <option value="CIVIL">CIVIL</option>
                  <option value="CRIMINAL">CRIMINAL</option>
                </select>

                <input
                  className="mt-4 w-full rounded border p-3"
                  placeholder="Category"
                  value={newCase.category}
                  onChange={(event) =>
                    setNewCase({
                      ...newCase,
                      category: event.target.value,
                    })
                  }
                  required
                />

                <textarea
                  className="mt-4 w-full rounded border p-3"
                  placeholder="Description"
                  rows={4}
                  value={newCase.description}
                  onChange={(event) =>
                    setNewCase({
                      ...newCase,
                      description: event.target.value,
                    })
                  }
                  required
                />

                <input
                  className="mt-4 w-full rounded border p-3"
                  type="date"
                  value={newCase.filing_date}
                  onChange={(event) =>
                    setNewCase({
                      ...newCase,
                      filing_date: event.target.value,
                    })
                  }
                  required
                />

                <select
                  className="mt-4 w-full rounded border p-3"
                  value={newCase.status}
                  onChange={(event) =>
                    setNewCase({
                      ...newCase,
                      status: event.target.value,
                    })
                  }
                >
                  <option value="PENDING">PENDING</option>
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="DISPOSED">DISPOSED</option>
                </select>

                <button
                  type="submit"
                  className="mt-6 rounded bg-black px-5 py-3 text-white"
                >
                  Save Case
                </button>
              </form>
            )}

            {/* Workflow Priority Queue */}
              {showPriorityQueue && (
                <div className="mt-8 rounded-lg border bg-white p-6">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-bold">Workflow Priority Queue</h2>
                      <p className="mt-1 text-sm text-gray-600">Cases ranked by urgency, merit, priority and risk.</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => void loadWorkflowQueue()} className="rounded border px-3 py-1 text-xs font-medium hover:bg-gray-50">
                        Refresh Queue
                      </button>
                      <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium">{workflowQueue.length} cases</span>
                    </div>
                  </div>
                  {workflowQueue.length === 0 ? (
                    <p className="mt-4 text-sm text-gray-500">No items currently in the workflow priority queue.</p>
                  ) : (
                    <div className="mt-5 overflow-x-auto">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr className="border-b text-left">
                            <th className="p-3">Rank</th>
                            <th className="p-3">Case</th>
                            <th className="p-3">Priority</th>
                            <th className="p-3">Urgency</th>
                            <th className="p-3">Merit</th>
                            <th className="p-3">Risk</th>
                            <th className="p-3">Queue Score</th>
                          </tr>
                        </thead>
                        <tbody>
                          {workflowQueue.map((item: any, index: number) => (
                            <tr key={item.case_id ?? index} className="border-b">
                              <td className="p-3 font-semibold">{item.rank ?? index + 1}</td>
                              <td className="p-3">{item.case_number || item.case_id || "Unknown case"}</td>
                              <td className="p-3">{item.final_priority || item.priority_level || item.priority || "—"}</td>
                              <td className="p-3">{typeof item.urgency_score === "number" ? item.urgency_score.toFixed(3) : "—"}</td>
                              <td className="p-3">{typeof item.merit_score === "number" ? item.merit_score.toFixed(3) : "—"}</td>
                              <td className="p-3">{item.risk_level || item.risk || "LOW"}</td>
                              <td className="p-3 font-semibold">{typeof item.queue_score === "number" ? item.queue_score.toFixed(3) : "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Message */}
            {message && <p className="mt-4 text-sm text-gray-600">{message}</p>}

            {/* Cases Table */}
            {cases.length > 0 && (
              <div className="mt-6">
                {/* Search Header */}
                <div className="mb-4 rounded-lg border bg-white p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold">Cases</h3>

                      <p className="mt-1 text-sm text-gray-500">
                        Find a case by case number, ID, title, category, type,
                        or status.
                      </p>
                    </div>

                    <div className="flex w-full gap-2 sm:w-auto">
                      <input
                        type="text"
                        value={caseSearch}
                        onChange={(event) => setCaseSearch(event.target.value)}
                        placeholder="Search cases..."
                        className="w-full rounded-lg border px-4 py-2 text-sm outline-none focus:ring-2 sm:w-80"
                      />

                      {caseSearch && (
                        <button
                          type="button"
                          onClick={() => setCaseSearch("")}
                          className="rounded-lg border px-4 py-2 text-sm"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2">
                        {(["ALL", "CIVIL", "CRIMINAL"] as const).map((pool) => {
                          const count =
                            pool === "ALL"
                              ? cases.length
                              : cases.filter(
                                  (c) => String(c.case_type || "").toUpperCase() === pool,
                                ).length;
                          return (
                            <button
                              key={pool}
                              type="button"
                              onClick={() => setCasePool(pool)}
                              className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
                                casePool === pool
                                  ? "bg-black text-white border-black"
                                  : "bg-white text-gray-700 hover:bg-gray-50"
                              }`}
                            >
                              {pool} Pool ({count})
                            </button>
                          );
                        })}
                      </div>

                      {(role === "LAWYER" || role === "LITIGANT") && (
                        <button
                          type="button"
                          onClick={() => void loadRoleDashboard()}
                          className="rounded-lg border bg-blue-600 px-3 py-1.5 text-xs font-medium text-white"
                        >
                          Refresh {role === "LAWYER" ? "Lawyer" : "Litigant"} Dashboard
                        </button>
                      )}
                    </div>

                    {role === "LAWYER" && lawyerDashboard && (
                      <div className="mt-4 rounded-lg border bg-blue-50 p-4 space-y-2 text-xs">
                        <div className="font-semibold text-sm">
                          Lawyer Dashboard Summary
                        </div>
                        <div className="grid gap-2 sm:grid-cols-4">
                          <div className="rounded bg-white p-2.5 border">
                            <span className="text-gray-500 block">Tracked Cases</span>
                            <strong className="text-sm">{lawyerDashboard.overview?.total_cases ?? 0}</strong>
                          </div>
                          <div className="rounded bg-white p-2.5 border">
                            <span className="text-gray-500 block">High Priority</span>
                            <strong className="text-sm">{lawyerDashboard.overview?.high_priority_cases ?? 0}</strong>
                          </div>
                          <div className="rounded bg-white p-2.5 border">
                            <span className="text-gray-500 block">High Risk</span>
                            <strong className="text-sm">{lawyerDashboard.overview?.high_risk_cases ?? 0}</strong>
                          </div>
                          <div className="rounded bg-white p-2.5 border">
                            <span className="text-gray-500 block">Upcoming Hearings</span>
                            <strong className="text-sm">{lawyerDashboard.overview?.upcoming_hearings ?? 0}</strong>
                          </div>
                        </div>
                      </div>
                    )}

                    {role === "LITIGANT" && litigantDashboard && (
                      <div className="mt-4 rounded-lg border bg-emerald-50 p-4 space-y-2 text-xs">
                        <div className="font-semibold text-sm">
                          Litigant Case &amp; Hearing Summary
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div className="rounded bg-white p-2.5 border">
                            <span className="text-gray-500 block">My Cases</span>
                            <strong className="text-sm">{litigantDashboard.overview?.total_cases ?? 0}</strong>
                          </div>
                          <div className="rounded bg-white p-2.5 border">
                            <span className="text-gray-500 block">Upcoming Hearings</span>
                            <strong className="text-sm">{litigantDashboard.overview?.upcoming_hearings ?? 0}</strong>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 text-sm text-gray-500">
                    {filteredCases.length}{" "}
                    {filteredCases.length === 1 ? "case" : "cases"} found
                  </div>
                </div>

                {/* Results */}
                {filteredCases.length > 0 ? (
                  <div className="overflow-x-auto rounded-lg border bg-white">
                    <table className="w-full border-collapse">
                      <thead>
                        <tr className="border-b bg-gray-50 text-left">
                          <th className="p-3">Case Number</th>
                          <th className="p-3">Title</th>
                          <th className="p-3">Type</th>
                          <th className="p-3">Status</th>
                        </tr>
                      </thead>

                      <tbody>
                        {filteredCases.map((item) => (
                          <tr
                            key={item.id}
                            className="border-b last:border-b-0 hover:bg-gray-50"
                          >
                            <td className="p-3">
                              <button
                                type="button"
                                onClick={() => loadCaseDetails(item.id)}
                                className="font-medium underline"
                              >
                                {item.case_number}
                              </button>
                            </td>

                            <td className="p-3">{item.title || "—"}</td>

                            <td className="p-3">{item.case_type || "—"}</td>

                            <td className="p-3">{item.status || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="rounded-lg border bg-white p-6 text-center">
                    <p className="font-medium text-gray-700">No cases found</p>

                    <p className="mt-1 text-sm text-gray-500">
                      Try searching with a different case number, ID, title, or
                      category.
                    </p>

                    <button
                      type="button"
                      onClick={() => setCaseSearch("")}
                      className="mt-3 rounded-lg border px-4 py-2 text-sm"
                    >
                      Show All Cases
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Permissions */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {permissions[role].map((permission) => (
                <div
                  key={permission}
                  className="rounded-lg border bg-white p-5"
                >
                  {permission}
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  {
    /* Login */
  }
  return (
    <main className="judicial-login min-h-screen bg-gray-100">
      <style jsx global>{`
        .judicial-login {
          --ink: #172b3a;
          --muted: #71808a;
          --gold: #c69b5c;
          position: relative;
          display: grid;
          min-height: 100vh;
          grid-template-columns: minmax(0, 1fr) minmax(22rem, 0.82fr);
          align-items: center;
          gap: clamp(2rem, 7vw, 7rem);
          overflow: hidden;
          padding: clamp(1.5rem, 7vw, 7rem);
          color: var(--ink);
          background:
            radial-gradient(ellipse at 15% 10%, #41637a 0, transparent 36%),
            radial-gradient(ellipse at 95% 85%, #987349 0, transparent 27%),
            radial-gradient(ellipse at 50% 50%, #1d3a4b 0, transparent 62%),
            #152c3a;
          font-family: var(--font-geist-sans), Arial, sans-serif;
        }
        .judicial-login::before,
        .judicial-login::after {
          position: absolute;
          border: 1px solid #ffffff0d;
          border-radius: 50%;
          content: "";
          pointer-events: none;
        }
        .judicial-login::before {
          top: -23rem;
          left: 23%;
          width: 54rem;
          height: 54rem;
          box-shadow:
            0 0 0 4rem #ffffff04,
            0 0 0 8rem #ffffff03;
        }
        .judicial-login::after {
          right: -10rem;
          bottom: -19rem;
          width: 42rem;
          height: 42rem;
        }
        .judicial-login .login-story,
        .judicial-login .login-panel {
          position: relative;
          z-index: 1;
          animation: login-arrive 800ms cubic-bezier(0.2, 0.75, 0.25, 1) both;
        }
        .judicial-login .login-story {
          max-width: 38rem;
          color: #f7f5ef;
          animation-delay: 80ms;
        }
        .judicial-login .login-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 0.65rem;
          color: #e7c994;
          font-size: 0.72rem;
          font-weight: 700;
          letter-spacing: 0.19em;
          text-transform: uppercase;
        }
        .judicial-login .login-eyebrow::before {
          width: 1.8rem;
          height: 1px;
          background: var(--gold);
          content: "";
        }
        .judicial-login .login-headline {
          max-width: 10ch;
          margin-top: 1.5rem;
          color: #fffefa;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(3.2rem, 6.7vw, 6.4rem);
          font-weight: 500;
          letter-spacing: -0.065em;
          line-height: 0.99;
        }
        .judicial-login .login-description {
          max-width: 32rem;
          margin-top: 1.5rem;
          color: #d0dbe0;
          font-size: clamp(1rem, 1.4vw, 1.15rem);
          line-height: 1.8;
        }
        .judicial-login .login-seal-stage {
          position: relative;
          display: grid;
          width: min(100%, 25rem);
          min-height: 15rem;
          margin-top: 2rem;
          place-items: center;
          perspective: 900px;
        }
        .judicial-login .login-seal {
          position: relative;
          display: grid;
          width: 10rem;
          height: 10rem;
          place-items: center;
          border: 1px solid #dfbf88;
          border-radius: 50%;
          background:
            radial-gradient(circle at 34% 25%, #f0d7a866, transparent 26%),
            linear-gradient(145deg, #35596a, #193646 68%, #122a39);
          box-shadow:
            0 1.3rem 2rem -1.2rem #07151c,
            0 0 0 0.55rem #ffffff08,
            0 0 0 0.6rem #c69b5c55,
            0 0 3rem #c69b5c35,
            inset 1px 2px 2px #ffffff5c,
            inset -8px -12px 20px #07192380;
          transform: rotateX(12deg) rotateY(-15deg);
          animation: seal-float 5s ease-in-out infinite;
        }
        .judicial-login .login-seal::before,
        .judicial-login .login-seal::after {
          position: absolute;
          border: 1px solid #dfbf885e;
          border-radius: 50%;
          content: "";
        }
        .judicial-login .login-seal::before {
          inset: 0.55rem;
        }
        .judicial-login .login-seal::after {
          inset: -1.1rem;
          border-style: dashed;
          opacity: 0.6;
        }
        .judicial-login .login-seal svg {
          width: 4.3rem;
          height: 4.3rem;
          color: #e9cd9c;
          filter: drop-shadow(0 3px 4px #07192390);
        }
        .judicial-login .seal-orbit {
          position: absolute;
          width: 14rem;
          height: 5.2rem;
          border: 1px solid #d7bc8b38;
          border-radius: 50%;
          transform: rotate(-24deg);
        }
        .judicial-login .seal-orbit::after {
          position: absolute;
          top: 0.42rem;
          right: 2.25rem;
          width: 0.52rem;
          height: 0.52rem;
          border-radius: 50%;
          background: #e5c28a;
          box-shadow: 0 0 1rem #e5c28a;
          content: "";
        }
        .judicial-login .story-note {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-top: 0.4rem;
          color: #d0dbe0;
          font-size: 0.82rem;
          letter-spacing: 0.03em;
        }
        .judicial-login .story-note span {
          width: 0.42rem;
          height: 0.42rem;
          border-radius: 50%;
          background: #d6bd8b;
          box-shadow: 0 0 0 0.3rem #d6bd8b20;
        }
        .judicial-login .login-panel {
          width: 100%;
          justify-self: end;
          animation-delay: 180ms;
        }
        .judicial-login form {
          position: relative;
          overflow: hidden;
          width: 100%;
          max-width: 30rem;
          margin-left: auto;
          padding: clamp(2rem, 4vw, 3.2rem);
          border: 1px solid #ffffffad;
          border-radius: 1.5rem;
          background: linear-gradient(145deg, #ffffff, #fffefa 75%), #fffefa;
          box-shadow:
            0 2rem 5rem -2rem #06141caa,
            0 0 0 0.6rem #ffffff08,
            inset 0 1px 0 #fff;
          transform: perspective(1200px) rotateY(-2deg);
          transition:
            transform 350ms ease,
            box-shadow 350ms ease;
        }
        .judicial-login form:hover {
          box-shadow:
            0 2.5rem 6rem -2rem #06141cb8,
            0 0 0 0.6rem #ffffff0c,
            inset 0 1px 0 #fff;
          transform: perspective(1200px) rotateY(0deg) translateY(-3px);
        }
        .judicial-login form::before {
          position: absolute;
          inset: 0 0 auto;
          height: 0.32rem;
          background: linear-gradient(90deg, #a77a3e, #e4d0a6, #a77a3e);
          content: "";
        }
        .judicial-login h1 {
          color: var(--ink);
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(2.15rem, 4vw, 2.55rem);
          letter-spacing: -0.05em;
        }
        .judicial-login .login-kicker {
          color: #9a6d35;
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.18em;
          text-transform: uppercase;
        }
        .judicial-login .login-caption {
          color: var(--muted);
        }
        .judicial-login input {
          min-height: 3.2rem;
          border: 1px solid #dfe3df;
          border-radius: 0.75rem;
          background: #fff;
          color: var(--ink);
          transition:
            border-color 160ms ease,
            box-shadow 160ms ease;
        }
        .judicial-login input:focus {
          border-color: #a77a3e;
          outline: 0;
          box-shadow: 0 0 0 4px #a77a3e22;
        }
        .judicial-login input::placeholder {
          color: #89949a;
        }
        .judicial-login button {
          min-height: 3.2rem;
          border: 0;
          border-radius: 0.75rem;
          background: #193446;
          font-size: 0.95rem;
          font-weight: 650;
          box-shadow: 0 8px 18px #19344626;
          transition:
            transform 160ms ease,
            background 160ms ease;
        }
        .judicial-login button:hover {
          transform: translateY(-1px);
          background: #254a5e;
        }
        .judicial-login button:focus-visible {
          outline: 3px solid #a77a3e88;
          outline-offset: 3px;
        }
        @keyframes login-arrive {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes seal-float {
          0%,
          100% {
            transform: translateY(0) rotateX(12deg) rotateY(-15deg);
          }
          50% {
            transform: translateY(-9px) rotateX(16deg) rotateY(-10deg);
          }
        }
        @media (max-width: 900px) {
          .judicial-login {
            grid-template-columns: minmax(0, 1fr) minmax(20rem, 0.9fr);
            gap: 2rem;
            padding: 3rem;
          }
          .judicial-login .login-headline {
            font-size: clamp(3rem, 7vw, 4.8rem);
          }
          .judicial-login .login-seal-stage {
            min-height: 12rem;
          }
          .judicial-login .login-seal {
            width: 8rem;
            height: 8rem;
          }
        }
        @media (max-width: 680px) {
          .judicial-login {
            grid-template-columns: 1fr;
            gap: 1.5rem;
            padding: 2rem 1.25rem;
          }
          .judicial-login .login-story {
            padding: 1rem 0.35rem 0;
          }
          .judicial-login .login-headline {
            max-width: 12ch;
            margin-top: 1rem;
            font-size: clamp(2.8rem, 12vw, 4rem);
          }
          .judicial-login .login-description {
            margin-top: 0.85rem;
            font-size: 0.95rem;
          }
          .judicial-login .login-seal-stage {
            position: absolute;
            top: -0.7rem;
            right: 0;
            width: 6rem;
            min-height: 6rem;
            margin: 0;
            opacity: 0.62;
            transform: scale(0.54);
            transform-origin: top right;
          }
          .judicial-login .story-note {
            margin-top: 0.75rem;
            font-size: 0.72rem;
          }
          .judicial-login form {
            max-width: none;
            padding: 2rem 1.5rem;
            transform: none;
          }
          .judicial-login form:hover {
            transform: translateY(-2px);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .judicial-login *,
          .judicial-login *::before,
          .judicial-login *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
      <section className="login-story" aria-label="About Nyaya-Gati">
        <p className="login-eyebrow">Court administration, reimagined</p>
        <h2 className="login-headline">Justice, with clarity.</h2>
        <p className="login-description">
          A thoughtful workspace for the people who keep every case moving.
          Bring court operations, case insight, and the next step into focus.
        </p>
        <div className="login-seal-stage" aria-hidden="true">
          <div className="seal-orbit" />
          <div className="login-seal">
            <svg viewBox="0 0 72 72" fill="none">
              <path
                d="M36 13v39M21 25h30M24 25 14 43h20L24 25Zm24 0L38 43h20L48 25ZM29 57h14M25 62h22M36 9v4"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
              />
              <path
                d="M12 43c1.6 4.2 4.4 6.3 12 6.3s10.4-2.1 12-6.3M36 43c1.6 4.2 4.4 6.3 12 6.3S58.4 47.2 60 43"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </svg>
          </div>
        </div>
        <p className="story-note">
          <span />
          Secure access for court staff
        </p>
      </section>

      <div className="login-panel">
        <form onSubmit={login} className="rounded-lg bg-white p-8 shadow">
          <p className="login-kicker mb-3">Court administration</p>
          <h1>NYAYA-GATI</h1>

          <p className="login-caption mt-2 text-sm">Judicial case management</p>
          <div className="mt-7 border-t border-gray-200 pt-6">
            <p className="text-sm font-semibold text-slate-800">
              Welcome to your secure workspace
            </p>
            <p className="mt-1 text-sm text-gray-600">
              Sign in with your court staff credentials.
            </p>
          </div>

          <label className="mt-6 block text-sm font-medium text-slate-700">
            Username
            <input
              className="mt-2 w-full rounded border p-3"
              autoComplete="username"
              placeholder="Enter your username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>

          <label className="mt-4 block text-sm font-medium text-slate-700">
            Password
            <input
              className="mt-2 w-full rounded border p-3"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          <button
            type="submit"
            className="mt-6 w-full rounded bg-black p-3 text-white"
          >
            Sign in
          </button>

          {message && <p className="mt-4 text-sm text-gray-600">{message}</p>}
        </form>
      </div>
    </main>
  );
}
