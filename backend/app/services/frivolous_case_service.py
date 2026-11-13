import re
from pathlib import Path

import joblib


BASE_DIR = Path(__file__).resolve().parents[3]

MODEL_PATH = (
    BASE_DIR
    / "ml"
    / "models"
    / "classification"
    / "xgboost_leakage_safe.joblib"
)


TARGET_PATTERNS = [
    r"\bfrivolous\b",
    r"\bvexatious\b",
    r"\babuse\s+of\s+the\s+process\s+of\s+(?:the\s+)?court\b",
    r"\babuse\s+of\s+process\b",
    r"\babuse\s+of\s+court\b",
    r"\bmisuse\s+of\s+process\b",
]


class FrivolousCaseDetectionService:
    def __init__(self, model_path: Path = MODEL_PATH):
        if not model_path.exists():
            raise FileNotFoundError(
                f"Frivolous-case model not found: {model_path}"
            )

        self.model = joblib.load(model_path)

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

    def predict(self, text: str) -> dict:
        if text is None or not str(text).strip():
            raise ValueError(
                "Case text is required for frivolous-case detection."
            )

        original_text = str(text)
        masked_text = self.mask_target_terms(original_text)

        probability = float(
            self.model.predict_proba(
                [masked_text]
            )[0][1]
        )

        probability = max(
            0.0,
            min(1.0, probability),
        )

        classification = self._classification(
            probability
        )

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
        }