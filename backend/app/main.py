from fastapi import FastAPI

app = FastAPI(
    title="NYAYA-GATI API",
    version="0.1.0",
    description="Explainable AI-powered judicial case management and decision-support system.",
)


@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "nyaya-gati-api",
        "version": "0.1.0",
    }