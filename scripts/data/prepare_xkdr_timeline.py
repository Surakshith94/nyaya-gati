from pathlib import Path

import pandas as pd

from ml.features.prepare_timeline_dataset import (
    prepare_timeline_dataset,
)


BASE_DIR = Path(__file__).resolve().parents[2]

INPUT_DIR = BASE_DIR / "data" / "processed" / "xkdr"
OUTPUT_DIR = INPUT_DIR / "timeline"


def save_split(
    name: str,
    split_name: str,
    X: pd.DataFrame,
    y: pd.Series,
) -> None:
    OUTPUT_DIR.mkdir(
        parents=True,
        exist_ok=True,
    )

    output = X.copy()
    output["target_actual_case_duration_days"] = y.values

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

    print("\nFeature columns:")
    print(list(prepared["train"][0].columns))

    for split_name, (X, y) in prepared.items():
        save_split(
            name,
            split_name,
            X,
            y,
        )

        print(
            f"Target mean: {y.mean():.2f}"
        )
        print(
            f"Target median: {y.median():.2f}"
        )
        print(
            f"Target min: {y.min():.0f}"
        )
        print(
            f"Target max: {y.max():.0f}"
        )


def main() -> None:
    process_dataset("bhc")
    process_dataset("ncltm")


if __name__ == "__main__":
    main()