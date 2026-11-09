from pathlib import Path
import pandas as pd

DATA_DIR = Path("data/processed/xkdr/timeline")

columns = [
    "case_age_days",
    "hearing_count_so_far",
    "days_since_last_hearing",
    "target_actual_case_duration_days",
]

for name in ["ncltm", "bhc"]:
    print(f"\n{'=' * 50}")
    print(name.upper())
    print("=" * 50)

    for split in ["train", "validation", "test"]:
        path = DATA_DIR / f"{name}_{split}.csv"
        df = pd.read_csv(path)

        print(f"\n{split.upper()} ({len(df)} rows)")

        print(
            df[columns]
            .describe()
            .loc[["mean", "50%", "std", "min", "max"]]
            .round(2)
        )