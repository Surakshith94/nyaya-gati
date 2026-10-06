from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import joblib
import pandas as pd


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"
MODEL_DIR = BASE_DIR / "ml" / "models"


FEATURE_COLUMNS = [
    "case_type",
    "case_category",
    "case_nature",
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "has_hearings",
]


def analyze(name: str):
    model_path = MODEL_DIR / f"{name}_timeline_baseline.joblib"
    validation_path = DATA_DIR / f"{name}_validation.csv"

    model = joblib.load(model_path)
    df = pd.read_csv(validation_path)

    preprocessor = model.named_steps["preprocessor"]

    regressor = next(
        step
        for name, step in model.named_steps.items()
        if hasattr(step, "feature_importances_")
    )

    feature_names = preprocessor.get_feature_names_out()

    importance = pd.Series(
        regressor.feature_importances_,
        index=feature_names,
    ).sort_values(ascending=False)

    print(f"\n{'=' * 60}")
    print(f"Feature importance: {name.upper()}")
    print(f"{'=' * 60}")

    for feature, value in importance.items():
        print(f"{feature:45s} {value:.6f}")

    print("\nTop 10 features:")
    print(importance.head(10).to_string())


if __name__ == "__main__":
    analyze("ncltm")