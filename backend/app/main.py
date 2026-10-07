from fastapi import FastAPI
from backend.app.api.timeline import router as timeline_router
from backend.app.api.merit import router as merit_router
from backend.app.api.urgency import router as urgency_router
from backend.app.api.prioritization import router as prioritization_router
from backend.app.api.explanation import router as explanation_router

app = FastAPI(
    title="NYAYA-GATI API",
    version="0.1.0",
    description="Explainable AI-powered judicial case management and decision-support system.",
)

app.include_router(timeline_router)
app.include_router(merit_router)
app.include_router(urgency_router)
app.include_router(prioritization_router)
app.include_router(explanation_router)

@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "nyaya-gati-api",
        "version": "0.1.0",
    }