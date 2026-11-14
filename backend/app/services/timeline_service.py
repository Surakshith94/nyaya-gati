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

CONFIDENCE_LEVEL = 0.90
CONFIDENCE_INTERVAL_RADIUS_DAYS = 41.475338587415095


class TimelinePredictionService:
    def __init__(self, model_path: Path = MODEL_PATH):
        if not model_path.exists():
            raise FileNotFoundError(
                f"Timeline model not found: {model_path}"
            )

        self.model = joblib.load(model_path)

    @staticmethod
    def build_summary(
        *,
        remaining_duration: float,
        estimated_disposal_date: date,
        confidence_level: float,
        estimated_disposal_date_lower: date,
        estimated_disposal_date_upper: date,
    ) -> str:
        return (
            f"Estimated disposal is "
            f"{estimated_disposal_date.strftime('%d %B %Y')}. "
            f"The case is expected to require approximately "
            f"{round(remaining_duration, 1)} more days. "
            f"With a {int(confidence_level * 100)}% empirical "
            f"prediction interval, the estimated disposal window is "
            f"{estimated_disposal_date_lower.strftime('%d %B %Y')} "
            f"to "
            f"{estimated_disposal_date_upper.strftime('%d %B %Y')}."
        )

    def get_feature_importance(self) -> list[dict]:
        preprocessor = self.model.named_steps["preprocessor"]
        regressor = self.model.named_steps["regressor"]

        feature_names = preprocessor.get_feature_names_out()
        importances = regressor.feature_importances_

        importance_map = {
            "case_age_days": 0.0,
            "hearing_count_so_far": 0.0,
            "days_since_last_hearing": 0.0,
            "has_hearings": 0.0,
            "case_type": 0.0,
            "case_category": 0.0,
            "case_nature": 0.0,
        }

        for feature_name, importance in zip(
            feature_names,
            importances,
        ):
            if feature_name.startswith("numeric__"):
                original_name = feature_name.replace(
                    "numeric__",
                    "",
                    1,
                )

                if original_name in importance_map:
                    importance_map[original_name] += float(
                        importance
                    )

            elif feature_name.startswith("categorical__"):
                categorical_name = feature_name.replace(
                    "categorical__",
                    "",
                    1,
                )

                for original_name in (
                    "case_type",
                    "case_category",
                    "case_nature",
                ):
                    if categorical_name.startswith(
                        original_name + "_"
                    ):
                        importance_map[original_name] += float(
                            importance
                        )
                        break

        results = [
            {
                "feature": feature,
                "importance": round(importance, 4),
            }
            for feature, importance in importance_map.items()
        ]

        results.sort(
            key=lambda item: item["importance"],
            reverse=True,
        )

        return results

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

        remaining_duration = max(
            0.0,
            predicted_duration - case_age_days,
        )

        confidence_interval_lower_days = max(
            0.0,
            remaining_duration
            - CONFIDENCE_INTERVAL_RADIUS_DAYS,
        )

        confidence_interval_upper_days = (
            remaining_duration
            + CONFIDENCE_INTERVAL_RADIUS_DAYS
        )

        estimated_disposal_date = (
            snapshot_date
            + timedelta(
                days=round(remaining_duration)
            )
        )

        estimated_disposal_date_lower = (
            snapshot_date
            + timedelta(
                days=round(
                    confidence_interval_lower_days
                )
            )
        )

        estimated_disposal_date_upper = (
            snapshot_date
            + timedelta(
                days=round(
                    confidence_interval_upper_days
                )
            )
        )

        timeline_summary = self.build_summary(
            remaining_duration=remaining_duration,
            estimated_disposal_date=estimated_disposal_date,
            confidence_level=CONFIDENCE_LEVEL,
            estimated_disposal_date_lower=(
                estimated_disposal_date_lower
            ),
            estimated_disposal_date_upper=(
                estimated_disposal_date_upper
            ),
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
            "estimated_disposal_date": (
                estimated_disposal_date
            ),
            "confidence_interval_lower_days": round(
                confidence_interval_lower_days,
                2,
            ),
            "confidence_interval_upper_days": round(
                confidence_interval_upper_days,
                2,
            ),
            "confidence_level": CONFIDENCE_LEVEL,
            "estimated_disposal_date_lower": (
                estimated_disposal_date_lower
            ),
            "estimated_disposal_date_upper": (
                estimated_disposal_date_upper
            ),
            "timeline_summary": timeline_summary,
        }