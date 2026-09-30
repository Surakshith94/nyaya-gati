from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import joblib
import pandas as pd
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score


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

TARGET_COLUMN = "target_actual_case_duration_days"


def evaluate(name: str, test_cases: int):
    test_path = DATA_DIR / f"{name}_test.csv"
    model_path = MODEL_DIR / f"{name}_timeline_baseline.joblib"

    test_df = pd.read_csv(test_path)
    model = joblib.load(model_path)

    X_test = test_df[FEATURE_COLUMNS]
    y_test = test_df[TARGET_COLUMN]

    predictions = model.predict(X_test)

    mae = mean_absolute_error(y_test, predictions)
    rmse = mean_squared_error(y_test, predictions) ** 0.5
    r2 = r2_score(y_test, predictions)

    print(f"\n{'=' * 60}")
    print(f"Final test evaluation: {name.upper()}")
    print(f"{'=' * 60}")

    print(f"Test snapshots: {len(test_df)}")
    print(f"Test cases:     {test_cases}")
    print("\nFinal test metrics:")
    print(f"  MAE  : {mae:.4f} days")
    print(f"  RMSE : {rmse:.4f} days")
    print(f"  R2   : {r2:.4f}")

    print("\nTarget summary:")
    print(f"  Mean   : {y_test.mean():.2f} days")
    print(f"  Median : {y_test.median():.2f} days")
    print(f"  Min    : {y_test.min():.2f} days")
    print(f"  Max    : {y_test.max():.2f} days")


if __name__ == "__main__":
    evaluate("ncltm", 52)