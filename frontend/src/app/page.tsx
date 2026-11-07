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
  ADMIN: ["Manage Users", "View Audit Logs", "All System Access"],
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

  const [newPetition, setNewPetition] = useState({
    petition_number: "",
    petition_type: "",
    title: "",
    description: "",
  });

  const [petitions, setPetitions] = useState<any[]>([]);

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

  const [fairnessInput, setFairnessInput] = useState({
    protected_positive_rate: "0.75",
    reference_positive_rate: "1.0",
  });
  const [showMeritForm, setShowMeritForm] = useState(false);

  const [showPrioritizationForm, setShowPrioritizationForm] = useState(false);

  const [prioritizationInput, setPrioritizationInput] = useState({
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

  const [prioritizationResult, setPrioritizationResult] = useState<any | null>(
    null,
  );

  const [meritInput, setMeritInput] = useState({
    legal_relevance: "0.9",
    factual_clarity: "0.8",
    urgency: "0.7",
    public_interest: "0.6",
    procedural_completeness: "0.9",
  });

  const [meritResult, setMeritResult] = useState<any | null>(null);

  const [fairnessResult, setFairnessResult] = useState<any | null>(null);

  const [showExplanationForm, setShowExplanationForm] = useState(false);

  const [showTimelineForm, setShowTimelineForm] = useState(false);

  const [timelineInput, setTimelineInput] = useState({
    case_nature: "Main",
  });

  const [timelineResult, setTimelineResult] = useState<any | null>(null);
  const [timelineHistory, setTimelineHistory] = useState<any[]>([]);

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
      setMessage("");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function runFairnessAudit(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token) return;

    setMessage("Running fairness audit...");

    try {
      const response = await fetch("http://localhost:8000/fairness/audit", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          protected_positive_rate: Number(
            fairnessInput.protected_positive_rate,
          ),
          reference_positive_rate: Number(
            fairnessInput.reference_positive_rate,
          ),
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

  async function calculateMerit(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token || !selectedCase) return;

    setMessage("Calculating merit score...");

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
            legal_relevance: Number(meritInput.legal_relevance),
            factual_clarity: Number(meritInput.factual_clarity),
            urgency: Number(meritInput.urgency),
            public_interest: Number(meritInput.public_interest),
            procedural_completeness: Number(meritInput.procedural_completeness),
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Merit calculation failed");
        return;
      }

      setMeritResult(data);
      setShowMeritForm(false);
      setMessage("Merit score calculated successfully");
    } catch {
      setMessage("Cannot connect to backend");
    }
  }

  async function calculatePrioritization(event: FormEvent) {
    event.preventDefault();

    const token = localStorage.getItem("access_token");

    if (!token || !selectedCase) return;

    setMessage("Calculating case prioritization...");

    try {
      const response = await fetch(
        `http://localhost:8000/prioritization/cases/${selectedCase.id}/score`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(
            Object.fromEntries(
              Object.entries(prioritizationInput).map(([key, value]) => [
                key,
                Number(value),
              ]),
            ),
          ),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Prioritization calculation failed");
        return;
      }

      setPrioritizationResult(data);
      setShowPrioritizationForm(false);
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
      const response = await fetch("http://localhost:8000/petitions/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          case_id: selectedCase.id,
          ...newPetition,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.detail || "Failed to create petition");
        return;
      }

      setMessage("Petition created successfully");
      setShowCreatePetition(false);

      setNewPetition({
        petition_number: "",
        petition_type: "",
        title: "",
        description: "",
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
      <main className="min-h-screen bg-gray-100 p-8">
        <div className="mx-auto max-w-5xl">
          <div className="rounded-lg bg-white p-8 shadow">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">NYAYA-GATI</h1>

                <p className="mt-2 text-gray-600">
                  Judicial Case Management System
                </p>
              </div>

              <button
                onClick={logout}
                className="rounded bg-black px-5 py-2 text-white"
              >
                Logout
              </button>
            </div>

            {/* Logged-in role */}
            <div className="mt-8 rounded-lg bg-gray-100 p-6">
              <p className="text-sm text-gray-500">Logged in as</p>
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
                    onClick={() => setShowMeritForm(true)}
                    className="ml-3 rounded bg-green-700 px-5 py-3 text-white"
                  >
                    Calculate Merit Score
                  </button>
                )}

                {["ADMIN", "JUDGE", "REGISTRAR"].includes(role) && (
                  <button
                    onClick={() => setShowPrioritizationForm(true)}
                    className="rounded bg-orange-600 px-5 py-3 text-white"
                  >
                    Calculate Prioritization
                  </button>
                )}

                {["ADMIN", "JUDGE", "REGISTRAR"].includes(role) && (
                  <button
                    onClick={() => setShowExplanationForm(true)}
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

                <form onSubmit={createPetition} className="mt-4 space-y-4">
                  <input
                    className="w-full rounded border p-3"
                    placeholder="Petition Number"
                    value={newPetition.petition_number}
                    onChange={(event) =>
                      setNewPetition({
                        ...newPetition,
                        petition_number: event.target.value,
                      })
                    }
                  />

                  <input
                    className="w-full rounded border p-3"
                    placeholder="Petition Type"
                    value={newPetition.petition_type}
                    onChange={(event) =>
                      setNewPetition({
                        ...newPetition,
                        petition_type: event.target.value,
                      })
                    }
                  />

                  <input
                    className="w-full rounded border p-3"
                    placeholder="Petition Title"
                    value={newPetition.title}
                    onChange={(event) =>
                      setNewPetition({
                        ...newPetition,
                        title: event.target.value,
                      })
                    }
                  />

                  <textarea
                    className="w-full rounded border p-3"
                    placeholder="Petition Description"
                    value={newPetition.description}
                    onChange={(event) =>
                      setNewPetition({
                        ...newPetition,
                        description: event.target.value,
                      })
                    }
                  />

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="rounded bg-black px-5 py-3 text-white"
                    >
                      Save Petition
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowCreatePetition(false)}
                      className="rounded bg-gray-500 px-5 py-3 text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
            {showMeritForm && selectedCase && (
              <div className="mt-6 rounded-lg border bg-gray-50 p-6">
                <h2 className="text-xl font-bold">Merit Scoring</h2>

                <form onSubmit={calculateMerit} className="mt-4 space-y-4">
                  {Object.entries(meritInput).map(([key, value]) => (
                    <div key={key}>
                      <label className="mb-1 block font-medium">
                        {key
                          .replaceAll("_", " ")
                          .replace(/\b\w/g, (c) => c.toUpperCase())}
                      </label>

                      <input
                        type="number"
                        min="0"
                        max="1"
                        step="0.01"
                        required
                        className="w-full rounded border p-3"
                        value={value}
                        onChange={(event) =>
                          setMeritInput({
                            ...meritInput,
                            [key]: event.target.value,
                          })
                        }
                      />
                    </div>
                  ))}

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="rounded bg-black px-5 py-3 text-white"
                    >
                      Calculate Score
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowMeritForm(false)}
                      className="rounded bg-gray-500 px-5 py-3 text-white"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {showPrioritizationForm && selectedCase && (
              <div className="mt-6 rounded-lg border bg-gray-50 p-6">
                <h2 className="text-xl font-bold">Case Prioritization</h2>

                <form
                  onSubmit={calculatePrioritization}
                  className="mt-4 space-y-4"
                >
                  {Object.entries(prioritizationInput).map(([key, value]) => (
                    <div key={key}>
                      <label className="mb-1 block font-medium">
                        {key
                          .replaceAll("_", " ")
                          .replace(/\b\w/g, (c) => c.toUpperCase())}
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="any"
                        required
                        className="w-full rounded border p-3"
                        value={value}
                        onChange={(event) =>
                          setPrioritizationInput({
                            ...prioritizationInput,
                            [key]: event.target.value,
                          })
                        }
                      />
                    </div>
                  ))}

                  <div className="flex gap-3">
                    <button
                      type="submit"
                      className="rounded bg-black px-5 py-3 text-white"
                    >
                      Calculate Priority
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowPrioritizationForm(false)}
                      className="rounded bg-gray-500 px-5 py-3 text-white"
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
                <h2 className="text-xl font-bold">Case History</h2>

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

                  <input
                    className="w-full rounded border p-3"
                    placeholder="Hearing Type"
                    value={newHearing.hearing_type}
                    onChange={(event) =>
                      setNewHearing({
                        ...newHearing,
                        hearing_type: event.target.value,
                      })
                    }
                  />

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
              <div className="mt-6 rounded-lg border bg-white p-6">
                <h2 className="text-xl font-bold">Merit Scoring Result</h2>

                <p className="mt-4 text-gray-600">Merit Score</p>

                <h3 className="text-3xl font-bold">
                  {meritResult.merit_score.toFixed(3)}
                </h3>

                <p className="mt-3">
                  <strong>Decision:</strong> {meritResult.decision}
                </p>

                <p className="mt-2 text-sm text-gray-500">
                  Record ID: {meritResult.id}
                </p>
              </div>
            )}

            {prioritizationResult && (
              <div className="mt-6 rounded-lg border bg-white p-6">
                <h2 className="text-xl font-bold">Prioritization Result</h2>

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
            {timelineResult && selectedCase && (
              <div className="mt-4 p-4 border rounded-lg">
                <h3 className="text-lg font-semibold mb-3">
                  Case Timeline Prediction
                </h3>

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
                className="mt-4 rounded-lg border p-5"
              >
                <h3 className="mb-4 text-lg font-semibold">Explainable AI</h3>

                {[
                  ["legal_relevance", "Legal Relevance"],
                  ["factual_clarity", "Factual Clarity"],
                  ["urgency", "Urgency"],
                  ["public_interest", "Public Interest"],
                  ["procedural_completeness", "Procedural Completeness"],
                ].map(([key, label]) => (
                  <div key={key} className="mb-3">
                    <label className="block text-sm font-medium">{label}</label>

                    <input
                      type="number"
                      min="0"
                      max="1"
                      step="0.1"
                      value={
                        explanationInput[key as keyof typeof explanationInput]
                      }
                      onChange={(e) =>
                        setExplanationInput({
                          ...explanationInput,
                          [key]: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded border px-3 py-2"
                    />
                  </div>
                ))}

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    placeholder="Case age days"
                    value={explanationInput.case_age_days}
                    onChange={(e) =>
                      setExplanationInput({
                        ...explanationInput,
                        case_age_days: e.target.value,
                      })
                    }
                    className="rounded border px-3 py-2"
                  />

                  <input
                    type="number"
                    placeholder="Days since last hearing"
                    value={explanationInput.days_since_last_hearing}
                    onChange={(e) =>
                      setExplanationInput({
                        ...explanationInput,
                        days_since_last_hearing: e.target.value,
                      })
                    }
                    className="rounded border px-3 py-2"
                  />

                  <input
                    type="number"
                    placeholder="Hearing count"
                    value={explanationInput.hearing_count}
                    onChange={(e) =>
                      setExplanationInput({
                        ...explanationInput,
                        hearing_count: e.target.value,
                      })
                    }
                    className="rounded border px-3 py-2"
                  />

                  <input
                    type="number"
                    placeholder="Predicted remaining days"
                    value={explanationInput.predicted_remaining_days}
                    onChange={(e) =>
                      setExplanationInput({
                        ...explanationInput,
                        predicted_remaining_days: e.target.value,
                      })
                    }
                    className="rounded border px-3 py-2"
                  />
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
                  className="ml-3 rounded border px-5 py-2"
                >
                  Cancel
                </button>
              </form>
            )}
            {explanationResult && (
              <div className="mt-5 rounded-lg border p-5">
                <h3 className="mb-4 text-xl font-semibold">
                  Explainable AI Result
                </h3>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-500">Merit Score</p>
                    <p className="text-xl font-bold">
                      {explanationResult.merit_score.toFixed(2)}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Urgency Score</p>
                    <p className="text-xl font-bold">
                      {explanationResult.urgency_score.toFixed(2)}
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
                  <h4 className="mb-3 font-semibold">
                    Why was this priority assigned?
                  </h4>

                  <div className="space-y-3">
                    {explanationResult.factors.map((factor: any) => (
                      <div key={factor.feature} className="rounded border p-3">
                        <p className="font-semibold">
                          {factor.feature.replaceAll("_", " ")}
                        </p>

                        <p className="text-sm">
                          Value: {factor.value.toFixed(2)}
                        </p>

                        <p className="text-sm">
                          Contribution: {factor.contribution.toFixed(2)}
                        </p>

                        <p className="mt-1 text-sm text-gray-600">
                          {factor.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 rounded bg-gray-100 p-3">
                  <p className="font-medium">Summary</p>
                  <p className="text-sm">{explanationResult.summary}</p>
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

                  <input
                    className="w-full rounded border p-3"
                    placeholder="Hearing Type"
                    value={updatedHearing.hearing_type}
                    onChange={(event) =>
                      setUpdatedHearing({
                        ...updatedHearing,
                        hearing_type: event.target.value,
                      })
                    }
                  />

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
              <div className="mt-6 rounded-lg border bg-white p-6">
                <h2 className="text-xl font-bold">Fairness Audit Dashboard</h2>

                <form onSubmit={runFairnessAudit} className="mt-4 space-y-4">
                  <input
                    type="number"
                    min="0"
                    max="1"
                    step="0.01"
                    required
                    className="w-full rounded border p-3"
                    placeholder="Protected Positive Rate"
                    value={fairnessInput.protected_positive_rate}
                    onChange={(event) =>
                      setFairnessInput({
                        ...fairnessInput,
                        protected_positive_rate: event.target.value,
                      })
                    }
                  />

                  <input
                    type="number"
                    min="0"
                    max="1"
                    step="0.01"
                    required
                    className="w-full rounded border p-3"
                    placeholder="Reference Positive Rate"
                    value={fairnessInput.reference_positive_rate}
                    onChange={(event) =>
                      setFairnessInput({
                        ...fairnessInput,
                        reference_positive_rate: event.target.value,
                      })
                    }
                  />

                  <button
                    type="submit"
                    className="rounded bg-black px-5 py-3 text-white"
                  >
                    Run Fairness Audit
                  </button>
                </form>

                {fairnessResult && (
                  <div className="mt-6 rounded-lg border p-5">
                    <p className="text-gray-600">Disparate Impact Ratio</p>

                    <h3 className="mt-2 text-3xl font-bold">
                      {fairnessResult.disparate_impact.toFixed(2)}
                    </h3>

                    <p className="mt-3 font-semibold">
                      {fairnessResult.alert
                        ? "Fairness Alert: Ratio below 0.80"
                        : "No Fairness Alert"}
                    </p>
                  </div>
                )}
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
              <button
                onClick={() => setShowFairness(!showFairness)}
                className="ml-3 rounded bg-purple-700 px-5 py-3 text-white"
              >
                Fairness Audit
              </button>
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

            {/* Message */}
            {message && <p className="mt-4 text-sm text-gray-600">{message}</p>}

            {/* Cases Table */}
            {cases.length > 0 && (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="p-3">Case Number</th>

                      <th className="p-3">Title</th>

                      <th className="p-3">Type</th>

                      <th className="p-3">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {cases.map((item) => (
                      <tr key={item.id} className="border-b">
                        <td className="p-3">
                          <button
                            onClick={() => loadCaseDetails(item.id)}
                            className="font-medium underline"
                          >
                            {item.case_number}
                          </button>
                        </td>

                        <td className="p-3">{item.title}</td>

                        <td className="p-3">{item.case_type}</td>

                        <td className="p-3">{item.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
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
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-6">
      <form
        onSubmit={login}
        className="w-full max-w-md rounded-lg bg-white p-8 shadow"
      >
        <h1 className="text-3xl font-bold">NYAYA-GATI</h1>

        <p className="mt-2 text-gray-600">Judicial Case Management System</p>

        <input
          className="mt-8 w-full rounded border p-3"
          placeholder="Username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
        />

        <input
          className="mt-4 w-full rounded border p-3"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />

        <button
          type="submit"
          className="mt-6 w-full rounded bg-black p-3 text-white"
        >
          Login
        </button>

        {message && <p className="mt-4 text-sm text-gray-600">{message}</p>}
      </form>
    </main>
  );
}
