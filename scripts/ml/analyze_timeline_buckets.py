from pathlib import Path
import sys

import pandas as pd

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

from ml.features.timeline_buckets import add_duration_bucket


DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr" / "timeline"


def analyze(name):
    print("\n" + "=" * 60)
    print(f"Timeline bucket distribution: {name}")
    print("=" * 60)

    for split in ["train", "validation", "test"]:
        path = DATA_DIR / f"{name}_{split}.csv"
        df = pd.read_csv(path)

        df = add_duration_bucket(df)

        counts = df["duration_bucket"].value_counts().reindex(
            [
                "0_30",
                "31_90",
                "91_180",
                "181_365",
                "365_plus",
            ],
            fill_value=0,
        )

        percentages = counts / len(df) * 100

        print(f"\n{split.upper()} ({len(df)} rows)")
        print("-" * 40)

        for bucket in counts.index:
            print(
                f"{bucket:>10}: "
                f"{counts[bucket]:>5} "
                f"({percentages[bucket]:6.2f}%)"
            )


if __name__ == "__main__":
    analyze("bhc")
    analyze("ncltm")