from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import joblib
import pandas as pd
import numpy as np
from sklearn.metrics import mean_absolute_error


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"
MODEL_PATH = (
    BASE_DIR
    / "ml"
    / "models"
    / "ncltm_timeline_gb_absolute_error.joblib"
)


def analyze():
    validation_df = pd.read_csv(
        DATA_DIR / "ncltm_validation.csv"
    )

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

    model = joblib.load(MODEL_PATH)

    X = validation_df[features]
    y = validation_df[target]

    predictions = model.predict(X)

    result = validation_df[
        [
            "case_age_days",
            target,
        ]
    ].copy()

    result["prediction"] = predictions
    result["absolute_error"] = (
        result[target] - result["prediction"]
    ).abs()

    result["age_group"] = pd.cut(
        result["case_age_days"],
        bins=[
            -1,
            30,
            60,
            120,
            180,
            365,
            float("inf"),
        ],
        labels=[
            "0_30",
            "31_60",
            "61_120",
            "121_180",
            "181_365",
            "365_plus",
        ],
    )

    print("\n" + "=" * 70)
    print("NCLT baseline error by case age")
    print("=" * 70)

    for group, data in result.groupby(
        "age_group",
        observed=False,
    ):
        if len(data) == 0:
            continue

        print(
            f"\n{group}: "
            f"{len(data)} samples"
        )

        print(
            f"  MAE : "
            f"{mean_absolute_error(data[target], data['prediction']):.2f}"
        )

        print(
            f"  Actual mean : "
            f"{data[target].mean():.2f}"
        )

        print(
            f"  Pred mean   : "
            f"{data['prediction'].mean():.2f}"
        )

        print(
            f"  Actual median : "
            f"{data[target].median():.2f}"
        )

        print(
            f"  Pred median   : "
            f"{data['prediction'].median():.2f}"
        )


if __name__ == "__main__":
    analyze()