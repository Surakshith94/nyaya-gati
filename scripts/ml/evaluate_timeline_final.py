from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import joblib
import numpy as np
import pandas as pd

from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"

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

TARGET_COLUMN = "target_actual_case_duration_days"


def evaluate():
    print("\n" + "=" * 70)
    print("FINAL NCLT TIMELINE TEST EVALUATION")
    print("=" * 70)

    test_df = pd.read_csv(
        DATA_DIR / "ncltm_test.csv"
    )

    model = joblib.load(MODEL_PATH)

    X_test = test_df[FEATURE_COLUMNS]
    y_test = test_df[TARGET_COLUMN]

    predictions = model.predict(X_test)

    errors = predictions - y_test
    absolute_errors = np.abs(errors)

    mae = mean_absolute_error(
        y_test,
        predictions,
    )

    rmse = np.sqrt(
        mean_squared_error(
            y_test,
            predictions,
        )
    )

    r2 = r2_score(
        y_test,
        predictions,
    )

    print(f"\nTest rows: {len(test_df)}")

    print("\nFinal metrics")
    print("-" * 40)
    print(f"MAE  : {mae:.4f} days")
    print(f"RMSE : {rmse:.4f} days")
    print(f"R2   : {r2:.4f}")

    print("\nTarget distribution")
    print("-" * 40)
    print(f"Mean   : {y_test.mean():.2f}")
    print(f"Median : {y_test.median():.2f}")
    print(f"Min    : {y_test.min():.2f}")
    print(f"Max    : {y_test.max():.2f}")

    print("\nPrediction distribution")
    print("-" * 40)
    print(f"Mean   : {predictions.mean():.2f}")
    print(f"Median : {np.median(predictions):.2f}")
    print(f"Min    : {predictions.min():.2f}")
    print(f"Max    : {predictions.max():.2f}")

    print("\nPrediction bias")
    print("-" * 40)
    print(f"Mean error : {errors.mean():.2f} days")
    print(f"Median error : {np.median(errors):.2f} days")

    print("\nAbsolute error")
    print("-" * 40)
    print(f"Median : {np.median(absolute_errors):.2f} days")
    print(f"P75    : {np.percentile(absolute_errors, 75):.2f} days")
    print(f"P90    : {np.percentile(absolute_errors, 90):.2f} days")
    print(f"P95    : {np.percentile(absolute_errors, 95):.2f} days")

    print("\nWithin-error thresholds")
    print("-" * 40)

    for threshold in [30, 60, 90]:
        percentage = (
            (absolute_errors <= threshold).mean() * 100
        )

        print(
            f"Within ±{threshold:>2} days: "
            f"{percentage:.2f}%"
        )


if __name__ == "__main__":
    evaluate()