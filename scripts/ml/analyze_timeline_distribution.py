from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import pandas as pd
import numpy as np

from ml.features.timeline_remaining import (
    build_remaining_duration_target,
)


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"


NUMERIC_COLUMNS = [
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "target_actual_case_duration_days",
]


def analyze(name: str):
    train_df = pd.read_csv(
        DATA_DIR / f"{name}_train.csv"
    )

    validation_df = pd.read_csv(
        DATA_DIR / f"{name}_validation.csv"
    )

    train_df = build_remaining_duration_target(train_df)
    validation_df = build_remaining_duration_target(
        validation_df
    )

    columns = NUMERIC_COLUMNS + [
        "remaining_duration_days"
    ]

    print(f"\n{'=' * 75}")
    print(f"TRAIN vs VALIDATION DISTRIBUTION: {name.upper()}")
    print(f"{'=' * 75}")

    for column in columns:
        train_values = train_df[column]
        validation_values = validation_df[column]

        print(f"\n{column}")

        print(
            f"  TRAIN      "
            f"mean={train_values.mean():8.2f}  "
            f"median={train_values.median():8.2f}  "
            f"P90={np.percentile(train_values, 90):8.2f}"
        )

        print(
            f"  VALIDATION "
            f"mean={validation_values.mean():8.2f}  "
            f"median={validation_values.median():8.2f}  "
            f"P90={np.percentile(validation_values, 90):8.2f}"
        )


if __name__ == "__main__":
    analyze("ncltm")