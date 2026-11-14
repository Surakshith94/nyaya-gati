import sys
from pathlib import Path

import pandas as pd

BASE_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BASE_DIR))

from ml.features.prepare_timeline_dataset import (
    prepare_timeline_dataset,
)


INPUT_DIR = BASE_DIR / "data" / "processed" / "xkdr"
OUTPUT_DIR = INPUT_DIR / "timeline"


def save_split(
    name: str,
    split_name: str,
    X: pd.DataFrame,
    targets: pd.DataFrame,
) -> None:
    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    output = X.copy()

    output["remaining_hearings"] = (
        targets["remaining_hearings"].values
    )

    output["remaining_hearings_bucket"] = (
        targets["remaining_hearings_bucket"].values
    )

    output["target_actual_case_duration_days"] = (
        targets["actual_case_duration_days"].values
    )

    path = (
        OUTPUT_DIR
        / f"{name}_{split_name}.csv"
    )

    output.to_csv(
        path,
        index=False,
    )

    print(
        f"{split_name.upper()}: "
        f"{len(output):,} rows → {path}"
    )

    print("Remaining-hearing buckets:")

    print(
        output[
            "remaining_hearings_bucket"
        ]
        .value_counts()
        .sort_index()
    )


def process_dataset(name: str) -> None:
    input_path = (
        INPUT_DIR
        / f"xkdr_{name}_hearing_snapshots.csv"
    )

    print(f"\n{'=' * 60}")
    print(name.upper())
    print(f"{'=' * 60}")
    print(f"Input: {input_path}")

    df = pd.read_csv(input_path)

    prepared = prepare_timeline_dataset(df)

    for split_name, (X, targets) in prepared.items():
        save_split(
            name,
            split_name,
            X,
            targets,
        )


def main() -> None:
    process_dataset("bhc")
    process_dataset("ncltm")


if __name__ == "__main__":
    main()
