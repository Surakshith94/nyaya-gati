from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import joblib
import pandas as pd
import numpy as np


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"
MODEL_DIR = BASE_DIR / "ml" / "models"


def analyze(name: str):
    validation_path = DATA_DIR / f"{name}_validation.csv"
    model_path = MODEL_DIR / f"{name}_timeline_baseline.joblib"

    df = pd.read_csv(validation_path)
    model = joblib.load(model_path)

    features = [
        "case_type",
        "case_category",
        "case_nature",
        "case_age_days",
        "hearing_count_so_far",
        "days_since_last_hearing",
        "has_hearings",
    ]

    target = "target_actual_case_duration_days"

    predictions = model.predict(df[features])
    actual = df[target].to_numpy()

    error = predictions - actual
    abs_error = np.abs(error)

    print(f"\n{'=' * 60}")
    print(f"Baseline analysis: {name.upper()}")
    print(f"{'=' * 60}")

    print(f"Validation samples: {len(df)}")

    print("\nActual duration:")
    print(f"  Mean:   {actual.mean():.2f}")
    print(f"  Median: {np.median(actual):.2f}")
    print(f"  Min:    {actual.min():.2f}")
    print(f"  Max:    {actual.max():.2f}")

    print("\nPredicted duration:")
    print(f"  Mean:   {predictions.mean():.2f}")
    print(f"  Median: {np.median(predictions):.2f}")
    print(f"  Min:    {predictions.min():.2f}")
    print(f"  Max:    {predictions.max():.2f}")

    print("\nErrors:")
    print(f"  Mean error:       {error.mean():.2f}")
    print(f"  Mean abs error:   {abs_error.mean():.2f}")
    print(f"  Median abs error: {np.median(abs_error):.2f}")

    print("\nError ranges:")
    print(f"  Within 30 days:  {(abs_error <= 30).mean() * 100:.2f}%")
    print(f"  Within 60 days:  {(abs_error <= 60).mean() * 100:.2f}%")
    print(f"  Within 90 days:  {(abs_error <= 90).mean() * 100:.2f}%")
    print(f"  Over 180 days:   {(abs_error > 180).mean() * 100:.2f}%")

    print("\nLargest errors:")
    largest = np.argsort(abs_error)[-10:][::-1]

    for index in largest:
        print(
            f"  actual={actual[index]:7.2f} | "
            f"predicted={predictions[index]:7.2f} | "
            f"error={error[index]:+8.2f}"
        )


if __name__ == "__main__":
    analyze("ncltm")