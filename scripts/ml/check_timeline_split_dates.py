from pathlib import Path
import pandas as pd

DATA_DIR = Path("data/processed/xkdr/timeline")

for name in ["ncltm", "bhc"]:
    print(f"\n{'=' * 50}")
    print(name.upper())
    print("=" * 50)

    for split in ["train", "validation", "test"]:
        path = DATA_DIR / f"{name}_{split}.csv"
        df = pd.read_csv(path)

        print(f"\n{split.upper()}")
        print(f"Rows: {len(df)}")
        print(f"Cases: {df['case_id'].nunique() if 'case_id' in df.columns else 'case_id not present'}")
        print(
            "Age:",
            f"min={df['case_age_days'].min()}",
            f"median={df['case_age_days'].median()}",
            f"max={df['case_age_days'].max()}",
        )

        if "snapshot_date" in df.columns:
            print(
                "Snapshot:",
                df["snapshot_date"].min(),
                "->",
                df["snapshot_date"].max(),
            )