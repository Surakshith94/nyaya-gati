from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.api.timeline import router as timeline_router
from backend.app.api.merit import router as merit_router
from backend.app.api.urgency import router as urgency_router
from backend.app.api.prioritization import router as prioritization_router
from backend.app.api.explanation import router as explanation_router
from backend.app.api.users import router as users_router  # Import the users router
from backend.app.api.auth import router as auth_router  # Import the auth router
from backend.app.api.cases import router as cases_router  # Import the cases router
from backend.app.api.hearings import router as hearings_router  # Import the hearings router
from backend.app.api.courtrooms import router as courtrooms_router  # Import the courtrooms router
from backend.app.api.petitions import router as petitions_router  # Import the petitions router 
from backend.app.api.audit_logs import router as audit_logs_router  # Import the audit logs router
from backend.app.api.fairness import router as fairness_router  # Import the fairness router
from backend.app.api import early_warning
from backend.app.api.scheduling import router as scheduling_router
from backend.app.api import what_if
from backend.app.api.notifications import router as notifications_router
from backend.app.api import workflow
from backend.app.api.frivolous_case import router as frivolous_case_router
from backend.app.api.dashboard import router as dashboard_router
from backend.app.api.lawyer_dashboard import (
    router as lawyer_dashboard_router,
)
from backend.app.api.litigant_dashboard import (
    router as litigant_dashboard_router,
)
from backend.app.api.vulnerability import router as vulnerability_router
from backend.app.api.documents import router as documents_router

app = FastAPI(
    title="NYAYA-GATI API",
    version="0.1.0",
    description="Explainable AI-powered judicial case management and decision-support system.",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(timeline_router)
app.include_router(merit_router)
app.include_router(urgency_router)
app.include_router(prioritization_router)
app.include_router(explanation_router)
app.include_router(users_router)  # Include the users router for user management endpoints
app.include_router(auth_router)  # Include the auth router for authentication endpoints
app.include_router(courtrooms_router)  # Include the courtrooms router for courtroom management endpoints
app.include_router(cases_router)  # Include the cases router for case management endpoints
app.include_router(hearings_router)  # Include the hearings router for hearing management endpoints
app.include_router(petitions_router)  # Include the petitions router for petition management endpoints
app.include_router(audit_logs_router)  # Include the audit logs router for audit log management endpoints
app.include_router(fairness_router)  # Include the fairness router for fairness evaluation endpoints
app.include_router(early_warning.router)
app.include_router(what_if.router)
app.include_router(notifications_router)
app.include_router(workflow.router)
app.include_router(frivolous_case_router)
app.include_router(scheduling_router)
app.include_router(dashboard_router)
app.include_router(lawyer_dashboard_router)
app.include_router(litigant_dashboard_router)
app.include_router(vulnerability_router)

@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "nyaya-gati-api",
        "version": "0.1.0",
    }
app.include_router(documents_router)
