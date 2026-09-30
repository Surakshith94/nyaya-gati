from pathlib import Path

import pandas as pd

from ml.features.timeline_temporal_split import temporal_case_split


BASE_DIR = Path(__file__).resolve().parents[2]
DATA_DIR = BASE_DIR / "data" / "processed" / "xkdr"


def inspect_split(
    name: str,
    train: pd.DataFrame,
    validation: pd.DataFrame,
    test: pd.DataFrame,
) -> None:

    print(f"\n{'=' * 60}")
    print(name.upper())
    print(f"{'=' * 60}")

    for split_name, data in [
        ("TRAIN", train),
        ("VALIDATION", validation),
        ("TEST", test),
    ]:
        print(f"\n{split_name}")
        print(f"Snapshots: {len(data):,}")
        print(f"Cases: {data['filing_no'].nunique():,}")
        print(
            f"Date range: "
            f"{data['snapshot_date'].min()} → "
            f"{data['snapshot_date'].max()}"
        )
        print(
            f"Target range: "
            f"{data['actual_case_duration_days'].min()} → "
            f"{data['actual_case_duration_days'].max()}"
        )

    train_cases = set(train["filing_no"])
    validation_cases = set(validation["filing_no"])
    test_cases = set(test["filing_no"])

    print("\nCASE OVERLAP")
    print("Train ∩ Validation:", len(train_cases & validation_cases))
    print("Train ∩ Test:", len(train_cases & test_cases))
    print("Validation ∩ Test:", len(validation_cases & test_cases))

    print("\nTOTALS")
    print(
        "All snapshots preserved:",
        len(train) + len(validation) + len(test),
    )


def process_dataset(name: str) -> None:
    path = DATA_DIR / f"xkdr_{name}_hearing_snapshots.csv"

    print(f"\nLoading: {path}")

    df = pd.read_csv(path)

    train, validation, test = temporal_case_split(
        df,
        train_ratio=0.70,
        validation_ratio=0.15,
    )

    inspect_split(
        name,
        train,
        validation,
        test,
    )


def main() -> None:
    process_dataset("bhc")
    process_dataset("ncltm")


if __name__ == "__main__":
    main()