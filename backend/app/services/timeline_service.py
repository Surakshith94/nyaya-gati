from datetime import date, timedelta
from pathlib import Path

import joblib
import pandas as pd


BASE_DIR = Path(__file__).resolve().parents[3]

MODEL_PATH = (
    BASE_DIR
    / "ml"
    / "models"
    / "ncltm_timeline_gb_absolute_error.joblib"
)


FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]


class TimelinePredictionService:
    def __init__(self, model_path: Path = MODEL_PATH):
        if not model_path.exists():
            raise FileNotFoundError(
                f"Timeline model not found: {model_path}"
            )

        self.model = joblib.load(model_path)

    def predict(
        self,
        *,
        case_type: str,
        case_category: str,
        case_nature: str,
        case_age_days: int,
        hearing_count_so_far: int,
        days_since_last_hearing: int,
        has_hearings: int,
        snapshot_date: date,
    ) -> dict:
        features = pd.DataFrame(
            [
                {
                    "case_type": case_type,
                    "case_category": case_category,
                    "case_nature": case_nature,
                    "case_age_days": case_age_days,
                    "hearing_count_so_far": hearing_count_so_far,
                    "days_since_last_hearing": days_since_last_hearing,
                    "has_hearings": has_hearings,
                }
            ]
        )

        predicted_duration = float(
            self.model.predict(
                features[FEATURE_COLUMNS]
            )[0]
        )

        predicted_duration = max(
            0.0,
            predicted_duration,
        )

        estimated_disposal_date = (
            snapshot_date
            + timedelta(days=round(predicted_duration))
        )

        remaining_duration = max(
            0.0,
            predicted_duration - case_age_days,
        )

        return {
            "predicted_total_duration_days": round(
                predicted_duration,
                2,
            ),
            "predicted_remaining_duration_days": round(
                remaining_duration,
                2,
            ),
            "estimated_disposal_date": estimated_disposal_date,
        }