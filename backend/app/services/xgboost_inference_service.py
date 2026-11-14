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


class XGBoostInferenceService:
    """
    Production inference wrapper for the leakage-safe XGBoost
    frivolous/abusive-case classifier.

    The persisted artifact contains the complete preprocessing +
    classifier pipeline:

        TF-IDF -> XGBoost
    """

    MODEL_NAME = "xgboost_leakage_safe"

    def __init__(
        self,
        model_path: Path = MODEL_PATH,
    ):
        if not model_path.exists():
            raise FileNotFoundError(
                f"XGBoost inference model not found: {model_path}"
            )

        self.model_path = model_path
        self.model = joblib.load(model_path)

        if not hasattr(self.model, "predict_proba"):
            raise TypeError(
                "XGBoost inference artifact does not provide "
                "predict_proba()."
            )

    def health(self) -> dict:
        return {
            "model": self.MODEL_NAME,
            "loaded": self.model is not None,
            "artifact": str(self.model_path),
            "artifact_exists": self.model_path.exists(),
        }

    def predict_probability(self, text: str) -> float:
        if text is None or not str(text).strip():
            raise ValueError(
                "Case text is required for XGBoost inference."
            )

        probability = float(
            self.model.predict_proba(
                [str(text)]
            )[0][1]
        )

        return max(
            0.0,
            min(1.0, probability),
        )

    def classify(self, probability: float) -> str:
        if probability >= 0.80:
            return "HIGH_RISK"

        if probability >= 0.50:
            return "REVIEW_REQUIRED"

        return "LOW_RISK"

    def predict(self, text: str) -> dict:
        probability = self.predict_probability(text)
        classification = self.classify(probability)

        return {
            "frivolous_probability": round(
                probability,
                4,
            ),
            "classification": classification,
            "review_required": classification != "LOW_RISK",
            "human_oversight_required": True,
            "model": self.MODEL_NAME,
        }
