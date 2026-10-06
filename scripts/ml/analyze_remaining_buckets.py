from pathlib import Path
import sys

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

import pandas as pd

from ml.features.timeline_remaining_buckets import (
    add_remaining_duration_target,
    add_remaining_duration_bucket,
)


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"


BUCKETS = [
    "0_30",
    "31_90",
    "91_180",
    "181_365",
    "365_plus",
]


def analyze(name):
    print("\n" + "=" * 60)
    print(f"Remaining-duration bucket distribution: {name}")
    print("=" * 60)

    for split in ["train", "validation", "test"]:
        path = DATA_DIR / f"{name}_{split}.csv"
        df = pd.read_csv(path)

        df = add_remaining_duration_target(df)
        df = add_remaining_duration_bucket(df)

        counts = (
            df["remaining_duration_bucket"]
            .value_counts()
            .reindex(BUCKETS, fill_value=0)
        )

        percentages = counts / len(df) * 100

        print(f"\n{split.upper()} ({len(df)} rows)")
        print("-" * 40)

        for bucket in BUCKETS:
            print(
                f"{bucket:>10}: "
                f"{counts[bucket]:>5} "
                f"({percentages[bucket]:6.2f}%)"
            )


if __name__ == "__main__":
    analyze("bhc")
    analyze("ncltm")