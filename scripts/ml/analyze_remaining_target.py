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

    for label, df in [
        ("TRAIN", train_df),
        ("VALIDATION", validation_df),
    ]:
        values = df["remaining_duration_days"]

        print(f"\n{'=' * 60}")
        print(f"{label}: {name.upper()}")
        print(f"{'=' * 60}")

        print(f"Samples: {len(values)}")
        print(f"Mean:    {values.mean():.2f}")
        print(f"Median:  {values.median():.2f}")
        print(f"Min:     {values.min():.2f}")
        print(f"Max:     {values.max():.2f}")

        print("\nPercentiles:")
        for p in [25, 50, 75, 90, 95, 99]:
            print(
                f"  P{p}: "
                f"{np.percentile(values, p):.2f}"
            )

        print("\nRanges:")
        print(
            f"  0-30 days:   "
            f"{((values <= 30).mean() * 100):.2f}%"
        )
        print(
            f"  31-90 days:  "
            f"{(((values > 30) & (values <= 90)).mean() * 100):.2f}%"
        )
        print(
            f"  91-180 days: "
            f"{(((values > 90) & (values <= 180)).mean() * 100):.2f}%"
        )
        print(
            f"  >180 days:   "
            f"{((values > 180).mean() * 100):.2f}%"
        )


if __name__ == "__main__":
    analyze("ncltm")