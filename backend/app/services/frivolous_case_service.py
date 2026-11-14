import re
from pathlib import Path

import joblib

from backend.app.services.xgboost_inference_service import (
    XGBoostInferenceService,
)


BASE_DIR = Path(__file__).resolve().parents[3]

MODEL_DIR = BASE_DIR / "ml" / "models" / "classification"

MODEL_PATHS = {
    "logistic_regression_leakage_safe":
        MODEL_DIR / "logistic_regression_leakage_safe.joblib",
    "svm_leakage_safe":
        MODEL_DIR / "svm_leakage_safe.joblib",
    "random_forest_leakage_safe":
        MODEL_DIR / "random_forest_leakage_safe.joblib",
}

DEFAULT_MODEL = "xgboost_leakage_safe"

TARGET_PATTERNS = [
    r"\bfrivolous\b",
    r"\bvexatious\b",
    r"\babuse\s+of\s+the\s+process\s+of\s+(?:the\s+)?court\b",
    r"\babuse\s+of\s+process\b",
    r"\babuse\s+of\s+court\b",
    r"\bmisuse\s+of\s+process\b",
]


class FrivolousCaseDetectionService:
    def __init__(self, model_paths: dict[str, Path] | None = None):
        self.model_paths = model_paths or MODEL_PATHS
        self.models = {}

        for model_name, model_path in self.model_paths.items():
            if not model_path.exists():
                raise FileNotFoundError(
                    f"Frivolous-case model not found: {model_path}"
                )

            self.models[model_name] = joblib.load(model_path)

        self.xgboost_service = XGBoostInferenceService()

    @property
    def available_models(self) -> tuple[str, ...]:
        return (
            DEFAULT_MODEL,
            *self.models.keys(),
        )

    @staticmethod
    def mask_target_terms(text: str) -> str:
        text = str(text)

        for pattern in TARGET_PATTERNS:
            text = re.sub(
                pattern,
                " LEGAL_TARGET_TERM ",
                text,
                flags=re.IGNORECASE,
            )

        return text

    @staticmethod
    def _classification(probability: float) -> str:
        if probability >= 0.80:
            return "HIGH_RISK"

        if probability >= 0.50:
            return "REVIEW_REQUIRED"

        return "LOW_RISK"

    @staticmethod
    def _explanation(
        probability: float,
        classification: str,
    ) -> str:
        if classification == "HIGH_RISK":
            return (
                "The classification model estimates a high probability "
                "that the case belongs to the frivolous/abusive category. "
                "Judicial or administrative review is required before "
                "any adverse action."
            )

        if classification == "REVIEW_REQUIRED":
            return (
                "The classification model identifies a meaningful "
                "frivolous/abusive-case risk. Human review is recommended "
                "before making any case-level determination."
            )

        return (
            "The classification model estimates a low probability "
            "of frivolous/abusive classification."
        )

    def predict(
        self,
        text: str,
        model_name: str = DEFAULT_MODEL,
    ) -> dict:
        if text is None or not str(text).strip():
            raise ValueError(
                "Case text is required for frivolous-case detection."
            )

        if model_name not in self.available_models:
            available = ", ".join(self.available_models)

            raise ValueError(
                f"Unknown classification model: {model_name}. "
                f"Available models: {available}"
            )

        masked_text = self.mask_target_terms(str(text))

        if model_name == DEFAULT_MODEL:
            result = self.xgboost_service.predict(masked_text)

            probability = result["frivolous_probability"]
            classification = result["classification"]

            return {
                "frivolous_probability": probability,
                "classification": classification,
                "review_required": result["review_required"],
                "human_oversight_required": True,
                "explanation": self._explanation(
                    probability,
                    classification,
                ),
                "model": DEFAULT_MODEL,
            }

        model = self.models[model_name]

        probability = float(
            model.predict_proba(
                [masked_text]
            )[0][1]
        )

        probability = max(
            0.0,
            min(1.0, probability),
        )

        classification = self._classification(probability)

        return {
            "frivolous_probability": round(
                probability,
                4,
            ),
            "classification": classification,
            "review_required": classification != "LOW_RISK",
            "human_oversight_required": True,
            "explanation": self._explanation(
                probability,
                classification,
            ),
            "model": model_name,
        }